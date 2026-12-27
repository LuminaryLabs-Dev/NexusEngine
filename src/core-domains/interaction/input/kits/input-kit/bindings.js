export function createInputBindings(bindings = {}) {
  return Object.freeze(Object.fromEntries(Object.entries(bindings).map(([device, map]) => [
    device,
    Object.freeze({ ...(map ?? {}) })
  ])));
}

export function resolveInputBinding(bindings = {}, device, action) {
  return bindings?.[device]?.[action] ?? null;
}

// Semantic actions live here. Hosts only sample buttons, keys and axes.
export function sceneInputBindings(overrides={}) {
  return createInputBindings({
    keyboard:{left:["KeyA","ArrowLeft"],right:["KeyD","ArrowRight"],
      forward:["KeyW","ArrowUp"],back:["KeyS","ArrowDown"],jump:["Space"],
      activate:["KeyE"],restart:["KeyR"],cancel:["Escape"],...overrides.keyboard},
    gamepad:{x:0,y:1,activate:0,jump:1,deadZone:.13,...overrides.gamepad},
    targets:overrides.targets
  });
}
