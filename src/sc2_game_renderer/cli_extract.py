"""extract: replay + observed player -> frame file. The only stage that needs SC2.

    python -m sc2_game_renderer.cli_extract REPLAY --player ID --out OUT.frames.jsonl.gz

Runs inside the sc2-extract Docker image (see docker/Dockerfile) — SC2 4.10 does not
launch on current macOS (docs/SPEC.md § Chief risk). `render` (slice 9) reads the
output file and never needs SC2 or Docker.

Two replay passes: fog on (the bot's view, same as before) and fog off (true enemy
positions). Both land in the same frame file so the viewer can toggle between them.
"""

import argparse
import asyncio
import sys
from pathlib import Path

from sc2_game_renderer.enemy_memory import EnemyMemory
from sc2_game_renderer.frame import enemy_actual_from_observation, frame_from_observation
from sc2_game_renderer.frame_file import ExtractedFrame, FrameFileWriter, GameHeader, write_frame_file
from sc2_game_renderer.sc2_stepper import ReplaySession

DEFAULT_SAMPLE_LOOPS = 4
DEFAULT_MEMORY_TTL_SECONDS = 60.0


async def _extract_fog_view(
    replay: Path,
    observed_id: int,
    out: Path,
    sample_loops: int,
    memory_ttl_seconds: float,
    max_frames: int | None,
) -> tuple[GameHeader, list[ExtractedFrame]]:
    memory = EnemyMemory(ttl_seconds=memory_ttl_seconds)
    frames: list[ExtractedFrame] = []

    async with ReplaySession(replay, observed_id) as session:
        header = GameHeader.from_game_info(
            session.game_info,
            bot_player_id=observed_id,
            sample_loops=sample_loops,
            memory_ttl_seconds=memory_ttl_seconds,
        )

        # Streamed straight to disk frame-by-frame (FrameFileWriter) rather than
        # buffered into a list and written once at the end — lets a consumer (e.g.
        # a web server) show the replay while it's still being extracted instead of
        # only once the whole game has been stepped. The fog-off pass rewrites the
        # finished file afterwards with true enemy positions attached.
        with FrameFileWriter(out, header) as writer:
            async for obs in session.observations(sample_loops):
                frame = frame_from_observation(obs, session.structure_type_ids, session.weapon_ranges)
                memory.update(frame)
                extracted = ExtractedFrame(
                    frame=frame, remembered_enemies=tuple(memory.remembered(frame.game_loop))
                )
                writer.write(extracted)
                frames.append(extracted)
                if max_frames is not None and len(frames) >= max_frames:
                    break

    return header, frames


async def _extract_enemy_actual(
    replay: Path,
    observed_id: int,
    sample_loops: int,
    max_frames: int | None,
) -> dict[int, tuple]:
    actual_by_loop: dict[int, tuple] = {}
    async with ReplaySession(replay, observed_id, disable_fog=True) as session:
        async for obs in session.observations(sample_loops):
            loop = obs.observation.game_loop
            actual_by_loop[loop] = enemy_actual_from_observation(
                obs, session.structure_type_ids, session.weapon_ranges
            )
            if max_frames is not None and len(actual_by_loop) >= max_frames:
                break
    return actual_by_loop


async def extract(
    replay: Path,
    observed_id: int,
    out: Path,
    sample_loops: int = DEFAULT_SAMPLE_LOOPS,
    memory_ttl_seconds: float = DEFAULT_MEMORY_TTL_SECONDS,
    max_frames: int | None = None,
) -> int:
    header, fog_frames = await _extract_fog_view(
        replay, observed_id, out, sample_loops, memory_ttl_seconds, max_frames
    )
    actual_by_loop = await _extract_enemy_actual(replay, observed_id, sample_loops, max_frames)

    merged = [
        ExtractedFrame(
            frame=ef.frame,
            remembered_enemies=ef.remembered_enemies,
            enemy_actual=actual_by_loop.get(ef.frame.game_loop),
        )
        for ef in fog_frames
    ]
    write_frame_file(out, header, merged)
    return len(merged)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("replay", type=Path)
    ap.add_argument("--player", type=int, required=True, help="observed player id (the bot)")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--sample-loops", type=int, default=DEFAULT_SAMPLE_LOOPS)
    ap.add_argument("--memory-ttl", type=float, default=DEFAULT_MEMORY_TTL_SECONDS)
    ap.add_argument("--max-frames", type=int, default=None, help="stop early (debugging)")
    args = ap.parse_args()

    replay = args.replay.resolve()
    if not replay.exists():
        sys.exit(f"not found: {replay}")

    count = asyncio.run(
        extract(replay, args.player, args.out, args.sample_loops, args.memory_ttl, args.max_frames)
    )
    print(f"wrote {count} frames to {args.out}")


if __name__ == "__main__":
    main()
