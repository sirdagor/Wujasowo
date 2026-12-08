// Wygenerowane z panelu labeler — edytuj przez PUT /api/*
window.ENEMY_TYPES = {
  "enemyTypes": {
    "INFANTRY": {
      "width": 34,
      "height": 58,
      "hp": 3,
      "attackCooldown": 0.6,
      "speed": 60,
      "baseY": 440,
      "animations": {
        "idle": {
          "frames": [
            "enemy_soldier_idle_1",
            "enemy_soldier_idle_2",
            "enemy_soldier_idle_3",
            "enemy_soldier_idle_4",
            "enemy_soldier_idle_5",
            "enemy_soldier_idle_6",
            "enemy_soldier_idle_7"
          ],
          "fps": 4,
          "loop": true
        },
        "walk": {
          "frames": [
            "enemy_soldier_walk_1",
            "enemy_soldier_walk_2",
            "enemy_soldier_walk_3",
            "enemy_soldier_walk_4",
            "enemy_soldier_walk_5"
          ],
          "fps": 10,
          "loop": true
        },
        "shoot": {
          "frames": [
            "enemy_soldier_shoot_1",
            "enemy_soldier_shoot_2",
            "enemy_soldier_shoot_3"
          ],
          "fps": 12,
          "loop": false
        },
        "grenade": {
          "frames": [
            "enemy_soldier_grenade_1",
            "enemy_soldier_grenade_2",
            "enemy_soldier_grenade_3",
            "enemy_soldier_grenade_4",
            "enemy_soldier_grenade_5"
          ],
          "fps": 12,
          "loop": false
        },
        "hit": {
          "frames": [
            "enemy_soldier_hit_1",
            "enemy_soldier_hit_2",
            "enemy_soldier_hit_3"
          ],
          "fps": 12,
          "loop": false
        },
        "death": {
          "frames": [
            "enemy_soldier_death_1",
            "enemy_soldier_death_2",
            "enemy_soldier_death_3"
          ],
          "fps": 8,
          "loop": false
        }
      },
      "animMap": {
        "idle": "idle",
        "walk": "walk",
        "run": "walk",
        "shoot": "shoot",
        "attack": "shoot",
        "grenade": "grenade",
        "hit": "hit",
        "death": "death",
        "jump": "idle",
        "crouch": "idle"
      }
    },
    "SHIELD": {
      "width": 38,
      "height": 62,
      "hp": 8,
      "shieldHp": 4,
      "attackCooldown": 1.0,
      "speed": 60,
      "baseY": 360,
      "animations": {
        "idle": {
          "frames": [
            "enemy_shield_idle_1",
            "enemy_shield_idle_2",
            "enemy_shield_idle_3",
            "enemy_shield_idle_4",
            "enemy_shield_idle_5",
            "enemy_shield_idle_6",
            "enemy_shield_idle_7"
          ],
          "fps": 4,
          "loop": true
        },
        "walk": {
          "frames": [
            "enemy_shield_walk_1",
            "enemy_shield_walk_2",
            "enemy_shield_walk_3",
            "enemy_shield_walk_4",
            "enemy_shield_walk_5"
          ],
          "fps": 9,
          "loop": true
        },
        "bash": {
          "frames": [
            "enemy_shield_bash_1",
            "enemy_shield_bash_2",
            "enemy_shield_bash_3",
            "enemy_shield_bash_4"
          ],
          "fps": 7,
          "loop": false
        },
        "hit": {
          "frames": [
            "enemy_shield_hit_1",
            "enemy_shield_hit_2"
          ],
          "fps": 12,
          "loop": false
        },
        "death": {
          "frames": [
            "enemy_shield_death_1",
            "enemy_shield_death_2",
            "enemy_shield_death_3",
            "enemy_shield_death_4",
            "enemy_shield_death_5"
          ],
          "fps": 8,
          "loop": false
        }
      },
      "animMap": {
        "idle": "idle",
        "walk": "walk",
        "run": "walk",
        "shoot": "bash",
        "attack": "bash",
        "hit": "hit",
        "death": "death",
        "jump": "idle",
        "crouch": "idle",
        "bash": "bash"
      }
    },
    "TANK": {
      "width": 142,
      "height": 72,
      "hp": 18,
      "attackCooldown": 1.6,
      "speed": 60,
      "baseY": 440,
      "animations": {
        "idle": {
          "frames": [
            "enemy_tank_idle_1",
            "enemy_tank_idle_2",
            "enemy_tank_idle_3",
            "enemy_tank_idle_4"
          ],
          "fps": 6,
          "loop": true
        },
        "move": {
          "frames": [
            "enemy_tank_attack2_1",
            "enemy_tank_attack2_2",
            "enemy_tank_attack2_3"
          ],
          "fps": 8,
          "loop": true
        },
        "attack": {
          "frames": [
            "enemy_tank_attack1_1",
            "enemy_tank_attack1_2",
            "enemy_tank_attack1_3"
          ],
          "fps": 6,
          "loop": false
        },
        "hit": {
          "frames": [
            "enemy_tank_hit_1",
            "enemy_tank_hit_2",
            "enemy_tank_hit_3",
            "enemy_tank_hit_4"
          ],
          "fps": 10,
          "loop": false
        },
        "death": {
          "frames": [
            "enemy_tank_death_1",
            "enemy_tank_death_2",
            "enemy_tank_death_3",
            "enemy_tank_death_4"
          ],
          "fps": 8,
          "loop": false
        }
      },
      "animMap": {
        "idle": "idle",
        "walk": "move",
        "run": "move",
        "shoot": "attack",
        "attack": "attack",
        "hit": "hit",
        "death": "death",
        "jump": "idle",
        "crouch": "idle",
        "move": "move"
      }
    },
    "HELICOPTER": {
      "width": 96,
      "height": 52,
      "hp": 12,
      "attackCooldown": 1.4,
      "speed": 60,
      "baseY": 180,
      "animations": {
        "hover": {
          "frames": [
            "helicopter_hover1",
            "helicopter_hover2",
            "helicopter_hover3",
            "helicopter_hover4",
            "helicopter_hover5",
            "helicopter_hover6",
            "helicopter_hover7",
            "helicopter_hover8"
          ],
          "fps": 8,
          "loop": true
        }
      },
      "animMap": {
        "idle": "hover",
        "walk": "hover",
        "run": "hover",
        "shoot": "hover",
        "attack": "hover",
        "hit": "hover",
        "death": "hover",
        "jump": "hover",
        "crouch": "hover",
        "hover": "hover"
      }
    },
    "HELICOPTER_ROCKET": {
      "width": 96,
      "height": 52,
      "hp": 12,
      "attackCooldown": 2.2,
      "speed": 60,
      "baseY": 180,
      "animations": {
        "hover": {
          "frames": [
            "helicopter_hover1",
            "helicopter_hover2",
            "helicopter_hover3",
            "helicopter_hover4",
            "helicopter_hover5",
            "helicopter_hover6",
            "helicopter_hover7",
            "helicopter_hover8"
          ],
          "fps": 8,
          "loop": true
        }
      },
      "animMap": {
        "idle": "hover",
        "walk": "hover",
        "run": "hover",
        "shoot": "hover",
        "attack": "hover",
        "hit": "hover",
        "death": "hover",
        "jump": "hover",
        "crouch": "hover",
        "hover": "hover"
      }
    },
    "HELICOPTER_MINIGUN": {
      "width": 96,
      "height": 52,
      "hp": 10,
      "attackCooldown": 0.5,
      "speed": 60,
      "baseY": 180,
      "animations": {
        "hover": {
          "frames": [
            "helicopter_hover1",
            "helicopter_hover2",
            "helicopter_hover3",
            "helicopter_hover4",
            "helicopter_hover5",
            "helicopter_hover6",
            "helicopter_hover7",
            "helicopter_hover8"
          ],
          "fps": 8,
          "loop": true
        }
      },
      "animMap": {
        "idle": "hover",
        "walk": "hover",
        "run": "hover",
        "shoot": "hover",
        "attack": "hover",
        "hit": "hover",
        "death": "hover",
        "jump": "hover",
        "crouch": "hover",
        "hover": "hover"
      }
    },
    "ARTILLERY": {
      "width": 84,
      "height": 42,
      "hp": 14,
      "attackCooldown": 2.0,
      "speed": 60,
      "baseY": 440,
      "animations": {
        "idle": {
          "frames": [
            "enemy_tank_idle_1",
            "enemy_tank_idle_2"
          ],
          "fps": 6,
          "loop": true
        },
        "attack": {
          "frames": [
            "enemy_tank_attack1_1",
            "enemy_tank_attack1_2"
          ],
          "fps": 6,
          "loop": false
        },
        "hit": {
          "frames": [
            "enemy_tank_hit_1",
            "enemy_tank_hit_2"
          ],
          "fps": 10,
          "loop": false
        },
        "death": {
          "frames": [
            "enemy_tank_death_1",
            "enemy_tank_death_2"
          ],
          "fps": 8,
          "loop": false
        }
      },
      "animMap": {
        "idle": "idle",
        "walk": "idle",
        "run": "idle",
        "shoot": "attack",
        "attack": "attack",
        "hit": "hit",
        "death": "death",
        "jump": "idle",
        "crouch": "idle"
      }
    }
  },
  "bosses": {
    "HAVOC": {
      "width": 173,
      "height": 74,
      "hp": 600,
      "attackCooldown": 2.0,
      "speed": 40,
      "baseY": 140,
      "animations": {
        "idle": {
          "frames": [
            "havoc_r3_c1",
            "havoc_r3_c2",
            "havoc_r3_c3",
            "havoc_r3_c4",
            "havoc_r3_c5",
            "havoc_r3_c6"
          ],
          "fps": 10,
          "loop": true
        },
        "move": {
          "frames": [
            "havoc_r7_c1"
          ],
          "fps": 8,
          "loop": true
        },
        "cannon": {
          "frames": [
            "havoc_r5_c1",
            "havoc_r5_c2",
            "havoc_r5_c3",
            "havoc_r5_c4"
          ],
          "fps": 12,
          "loop": false
        },
        "missile": {
          "frames": [
            "havoc_r2_c1",
            "havoc_r2_c2"
          ],
          "fps": 10,
          "loop": false
        },
        "hit": {
          "frames": [
            "havoc_r8_c1",
            "havoc_r8_c2",
            "havoc_r8_c3",
            "havoc_r8_c4",
            "havoc_r8_c5"
          ],
          "fps": 12,
          "loop": false
        },
        "destroyed": {
          "frames": [
            "havoc_r1_c1",
            "havoc_r1_c2"
          ],
          "fps": 8,
          "loop": false
        }
      },
      "animMap": {
        "idle": "idle",
        "walk": "move",
        "run": "move",
        "shoot": "cannon",
        "attack": "cannon",
        "grenade": "missile",
        "hit": "hit",
        "death": "destroyed",
        "jump": "idle",
        "crouch": "idle",
        "move": "move",
        "cannon": "cannon",
        "missile": "missile",
        "destroyed": "destroyed"
      }
    }
  }
};