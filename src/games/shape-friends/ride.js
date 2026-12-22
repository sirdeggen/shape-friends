// A loose piece is a small matter.js body on a soft spring.
// For a short moment it is extra heavy, so a long trip dips and then settles
// instead of sliding home in a straight line. Bodies do not collide: the
// puzzle decides the spot, and the wood only has to feel like it has weight.
// The world's own loop calls step(); nothing here starts a frame.

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';

const { Body, Events } = Matter;

const STEP = 1000 / 60;
const STEP2 = STEP * STEP;
/** Spring strength, in pixels of velocity per pixel of distance per step. */
const K = 0.016;
/** How quickly that velocity is spent. Low enough to leave one small bounce. */
const DAMP = 0.2;
/** Steps that carry the extra downward pull. About a quarter of a second. */
const WEIGHT_STEPS = 14;

export function createTable() {
  const world = createWorld({ width: 1200, height: 800, gravity: 0.9, floor: false });
  world.engine.enableSleeping = false;
  const riders = new Map();

  Events.on(world.engine, 'beforeUpdate', () => {
    const g = world.engine.gravity.y * world.engine.gravity.scale * STEP2;
    for (const rider of riders.values()) {
      if (!rider.moving) continue;
      const body = rider.body;
      const dx = rider.target.x - body.position.x;
      const dy = rider.target.y - body.position.y;
      const heavy = rider.left > 0 ? rider.weight : 0;
      if (rider.left > 0) rider.left -= 1;
      Body.applyForce(body, body.position, {
        x: (body.mass * (dx * K - body.velocity.x * DAMP)) / STEP2,
        y: (body.mass * (dy * K - body.velocity.y * DAMP - g + heavy)) / STEP2,
      });
    }
  });

  function ensure(id, x, y) {
    const found = riders.get(id);
    if (found) return found;
    const body = world.addBall(x, y, 18, {
      frictionAir: 0.012,
      density: 0.0035,
      restitution: 0.16,
      inertia: Infinity,
      collisionFilter: { group: -1, mask: 0 },
    });
    const rider = {
      id,
      body,
      moving: false,
      target: { x, y },
      weight: 0,
      left: 0,
      onRest: null,
    };
    riders.set(id, rider);
    return rider;
  }

  function pin(rider, x, y) {
    rider.moving = false;
    rider.onRest = null;
    rider.left = 0;
    rider.target = { x, y };
    Body.setStatic(rider.body, true);
    Body.setPosition(rider.body, { x, y });
    Body.setVelocity(rider.body, { x: 0, y: 0 });
    Body.setAngle(rider.body, 0);
  }

  return {
    /**
     * Let the piece travel from (x, y) to target.
     * The callback runs once, when it is resting. A very short hop does not travel.
     */
    fly(id, x, y, target, onRest) {
      const rider = ensure(id, x, y);
      const travel = Math.hypot(target.x - x, target.y - y);
      Body.setStatic(rider.body, false);
      Body.setPosition(rider.body, { x, y });
      Body.setVelocity(rider.body, { x: 0, y: 0 });
      Body.setAngle(rider.body, 0);
      rider.target = { x: target.x, y: target.y };
      rider.onRest = null;
      rider.moving = false;
      // A nudge is not a trip. The caller puts the piece down itself.
      if (travel < 1.5) {
        pin(rider, target.x, target.y);
        return false;
      }
      // Longer trips carry more of the dip. A short carry barely sags.
      rider.weight = Math.min(0.55, travel * 0.00095);
      rider.left = WEIGHT_STEPS;
      rider.onRest = typeof onRest === 'function' ? onRest : null;
      rider.moving = true;
      return true;
    },

    /** Stop a piece where it is. The rest callback is dropped. */
    cancel(id) {
      const rider = riders.get(id);
      if (!rider) return;
      rider.onRest = null;
      rider.moving = false;
      rider.left = 0;
      Body.setVelocity(rider.body, { x: 0, y: 0 });
      Body.setStatic(rider.body, true);
    },

    moving() {
      for (const rider of riders.values()) if (rider.moving) return true;
      return false;
    },

    place(id) {
      const rider = riders.get(id);
      if (!rider) return null;
      return world.place(rider.body);
    },

    /** Advance the table. Returns true while any piece is still on its way. */
    step(ms) {
      if (!this.moving()) return false;
      world.step(ms);
      const done = [];
      for (const rider of riders.values()) {
        if (!rider.moving) continue;
        const at = world.place(rider.body);
        const dist = Math.hypot(at.x - rider.target.x, at.y - rider.target.y);
        const speed = rider.body.speed || 0;
        if (dist < 1.8 && speed < 0.5) {
          const cb = rider.onRest;
          pin(rider, rider.target.x, rider.target.y);
          if (cb) done.push(cb);
        }
      }
      for (const cb of done) {
        try {
          cb();
        } catch {
          // A picture failing must not freeze the other pieces.
        }
      }
      return this.moving();
    },

    clear() {
      for (const rider of riders.values()) world.remove(rider.body);
      riders.clear();
    },

    destroy() {
      this.clear();
      world.destroy();
    },
  };
}
