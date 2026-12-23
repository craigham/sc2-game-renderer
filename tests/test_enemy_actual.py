"""Fog-off observations include enemy units the bot cannot see.

The checked-in observation fixture was captured with fog on, so it never contains
Hidden enemies. These tests add a Hidden enemy to a real observation proto and
assert the mapper keeps the fog-limited Frame unchanged while a separate helper
collects the true positions.
"""

import copy

from s2clientprotocol import raw_pb2, sc2api_pb2

from sc2_game_renderer.frame import enemy_actual_from_observation, frame_from_observation

from .fixture_io import FIXTURES_DIR, read_records

HIDDEN_TAG = 9_990_001_111
HIDDEN_X = 40.5
HIDDEN_Y = 51.25


def _load_observations():
    return list(
        read_records(FIXTURES_DIR / "4891371" / "observations.pb.gz", sc2api_pb2.ResponseObservation)
    )


def _observation_with_hidden_enemy():
    obs = copy.deepcopy(_load_observations()[0])
    unit = obs.observation.raw_data.units.add()
    unit.alliance = raw_pb2.Enemy
    unit.display_type = raw_pb2.Hidden
    unit.tag = HIDDEN_TAG
    unit.unit_type = 48  # Marine
    unit.owner = 1
    unit.pos.x = HIDDEN_X
    unit.pos.y = HIDDEN_Y
    unit.health = 45
    unit.health_max = 45
    unit.radius = 0.375
    unit.build_progress = 1.0
    return obs


def test_fog_limited_frame_still_omits_hidden_enemies():
    frame = frame_from_observation(_observation_with_hidden_enemy())
    tags = {u.tag for u in frame.enemy_visible} | {u.tag for u in frame.enemy_snapshot}
    assert HIDDEN_TAG not in tags
    assert frame.enemy_visible == ()
    assert frame.enemy_snapshot == ()


def test_enemy_actual_includes_hidden_unit_position_and_health():
    actual = enemy_actual_from_observation(_observation_with_hidden_enemy())
    hidden = next(u for u in actual if u.tag == HIDDEN_TAG)
    assert hidden.x == HIDDEN_X
    assert hidden.y == HIDDEN_Y
    assert hidden.health == 45
    assert hidden.unit_type == 48


def test_enemy_actual_includes_visible_and_snapshot_enemies_from_the_fixture():
    obs = _load_observations()[42]
    frame = frame_from_observation(obs)
    actual = enemy_actual_from_observation(obs)
    actual_tags = {u.tag for u in actual}
    fog_tags = {u.tag for u in frame.enemy_visible} | {u.tag for u in frame.enemy_snapshot}
    assert fog_tags <= actual_tags
    assert len(actual) == len(fog_tags)


def test_fixture_fog_on_observations_have_no_hidden_enemies():
    # Documents the current fixture: fog-on capture never stored Hidden units.
    for obs in _load_observations():
        hidden = [
            u
            for u in obs.observation.raw_data.units
            if u.alliance == raw_pb2.Enemy and u.display_type == raw_pb2.Hidden
        ]
        assert hidden == []
