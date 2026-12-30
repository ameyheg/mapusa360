// Uses Margao360's REAL sculpted vehicle builders (scene/margao-vehicles.js):
// hatch/sedan/suv cars, black-and-yellow auto-rickshaws, detailed Goan buses with seated
// drivers & passengers, City/Retro/Roadster two-wheelers with helmeted riders, and GA03 Mapusa plates!
import { createMargaoVehicles } from "./margao-vehicles.js";

export function createVehicles(THREE, root, art) {
  const mv = createMargaoVehicles(THREE, art);
  const vehicles = [];

  // Parked KTC / local buses at Mapusa KTC Bus Stand (south bays)
  for (let i = 0; i < 3; i++) {
    const bus = mv.makeServiceVehicle("bus", i === 0 ? 5 : i === 1 ? 1 : 2);
    bus.root.position.set(-24 + i * 9.8, 0.05, 42.5);
    bus.root.rotation.y = Math.PI * 0.5;
    root.add(bus.root);
  }

  // Parked black-and-yellow auto-rickshaws & cars near Taxi & Pilot Stand
  for (let i = 0; i < 2; i++) {
    const rick = mv.makeServiceVehicle("rickshaw");
    rick.root.position.set(-14.5 + i * 3.8, 0.05, 25.0);
    rick.root.rotation.y = 0.08;
    root.add(rick.root);
  }
  const parkedCar = mv.makeCar("#dad8cd", "hatch", true);
  parkedCar.root.position.set(-6.5, 0.05, 25.2);
  parkedCar.root.rotation.y = 0.05;
  root.add(parkedCar.root);

  // Parked scooters / motorcycle pilots at Pilot Stand
  const parkedColors = ["#4e555c", "#bd6651", "#d7c7ac", "#2c525a", "#cc9f34"];
  for (let i = 0; i < 5; i++) {
    const sc = mv.makeScooter(parkedColors[i % parkedColors.length], null, true, i % 5);
    sc.root.position.set(-14.2 + i * 1.65, 0.05, 20.6);
    sc.root.rotation.y = Math.PI * 0.22;
    root.add(sc.root);
  }

  // Moving traffic loop around Gandhi Chowk & Market Road
  const roadLoopPts = [
    new THREE.Vector3(-56, 0.05, -5.2),
    new THREE.Vector3(-22, 0.05, -5.2),
    new THREE.Vector3(-11.8, 0.05, -4.8),
    new THREE.Vector3(-8.5, 0.05, 6.2),
    new THREE.Vector3(0, 0.05, 9.8),
    new THREE.Vector3(9.5, 0.05, 6.0),
    new THREE.Vector3(12.2, 0.05, -3.5),
    new THREE.Vector3(24, 0.05, -5.2),
    new THREE.Vector3(52, 0.05, -5.2),
    new THREE.Vector3(52, 0.05, 1.0),
    new THREE.Vector3(24, 0.05, 0.8),
    new THREE.Vector3(11.6, 0.05, 4.2),
    new THREE.Vector3(0, 0.05, -10.8),
    new THREE.Vector3(-10.8, 0.05, -3.0),
    new THREE.Vector3(-24, 0.05, 0.8),
    new THREE.Vector3(-56, 0.05, 0.8)
  ];
  const trafficCurve = new THREE.CatmullRomCurve3(roadLoopPts, true, "centripetal");

  const specs = [
    { v: mv.makeServiceVehicle("bus", 2), t: 0.04, speed: 0.020 },
    { v: mv.makeServiceVehicle("bus", 3), t: 0.56, speed: 0.019 },
    { v: mv.makeCar("#153e4e", "suv"), t: 0.14, speed: 0.030 },
    { v: mv.makeServiceVehicle("rickshaw"), t: 0.23, speed: 0.028 },
    { v: mv.makeScooter("#a5533f", "#302b2c", false, 2), t: 0.31, speed: 0.040 },
    { v: mv.makeCar("#985249", "sedan"), t: 0.42, speed: 0.031 },
    { v: mv.makeScooter("#467274", "#e5c9a0", false, 1), t: 0.50, speed: 0.043 },
    { v: mv.makeCar("#dad8cd", "hatch"), t: 0.66, speed: 0.032 },
    { v: mv.makeServiceVehicle("rickshaw"), t: 0.74, speed: 0.027 },
    { v: mv.makeScooter("#cc9f34", "#28282a", false, 4), t: 0.82, speed: 0.042 },
    { v: mv.makeCar("#d5c69e", "hatch"), t: 0.90, speed: 0.030 },
    { v: mv.makeScooter("#395764", "#c5b88b", false, 0), t: 0.96, speed: 0.039 }
  ];
  for (const s of specs) {
    root.add(s.v.root);
    vehicles.push(s);
  }

  // Player-drivable sculpted Margao360 Retro scooter with seated rider & headlamp!
  const playerRig = mv.makeScooter("#bd4a32", "#f2dfc0", false, 1);
  const playerScooter = playerRig.root;
  playerScooter.position.set(14, 0.05, 2.2);
  playerScooter.rotation.y = -Math.PI / 2;
  playerScooter.visible = false;
  const spot = new THREE.SpotLight("#ffe9a6", 0, 26, Math.PI / 6, 0.55, 1.2);
  spot.position.set(0, 1.08, 0.8);
  const tgt = new THREE.Object3D();
  tgt.position.set(0, 0.0, 14);
  playerScooter.add(tgt);
  spot.target = tgt;
  playerScooter.add(spot);
  playerScooter.userData.headlight = spot;
  root.add(playerScooter);

  let scooterSpeed = 0;
  let scooterYaw = -Math.PI / 2;

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  function spinWheels(v, dist) {
    if (!v.wheels || !v.radius) return;
    const dAng = dist / v.radius;
    for (const w of v.wheels) w.rotation.x += dAng;
  }

  function updateTraffic(dt, trafficRatio, roadClosed) {
    const targetCount = roadClosed ? 0 : Math.round(vehicles.length * trafficRatio);
    const loopLen = trafficCurve.getLength();
    vehicles.forEach((s, idx) => {
      s.v.root.visible = idx < targetCount;
      if (!s.v.root.visible) return;
      const step = s.speed * dt;
      s.t = (s.t + step) % 1;
      trafficCurve.getPointAt(s.t, tmpPos);
      trafficCurve.getTangentAt(s.t, tmpTan);
      s.v.root.position.copy(tmpPos);
      s.v.root.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
      spinWheels(s.v, step * loopLen);
    });
  }

  function updatePlayerScooter(dt, keys, nightFactor) {
    const throttle = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    const steer = (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) - (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0);
    if (throttle > 0) scooterSpeed = Math.min(13.5, scooterSpeed + 9.5 * dt);
    else if (throttle < 0) scooterSpeed = Math.max(-3.5, scooterSpeed - 12 * dt);
    else scooterSpeed *= Math.pow(0.24, dt);

    if (Math.abs(scooterSpeed) > 0.15) {
      scooterYaw += steer * 1.85 * dt * Math.sign(scooterSpeed);
    }
    const nx = playerScooter.position.x + Math.sin(scooterYaw) * scooterSpeed * dt;
    const nz = playerScooter.position.z + Math.cos(scooterYaw) * scooterSpeed * dt;
    const dChowk = Math.hypot(nx, nz);
    if (dChowk > 8.6 && Math.abs(nx) < 62 && nz > -55 && nz < 50) {
      playerScooter.position.x = nx;
      playerScooter.position.z = nz;
      spinWheels(playerRig, scooterSpeed * dt);
    } else if (dChowk <= 8.6) {
      scooterSpeed *= -0.2;
    }
    playerScooter.rotation.y = scooterYaw;
    if (playerScooter.userData.headlight) {
      playerScooter.userData.headlight.intensity = nightFactor > 0.2 ? 32 : 0;
    }
    return { kmh: Math.round(Math.abs(scooterSpeed) * 3.6), yaw: scooterYaw, pos: playerScooter.position };
  }

  function resetPlayerScooter() {
    playerScooter.position.set(14, 0.05, 2.2);
    scooterYaw = -Math.PI / 2;
    scooterSpeed = 0;
    playerScooter.rotation.y = scooterYaw;
  }

  return {
    updateTraffic,
    updatePlayerScooter,
    resetPlayerScooter,
    updateLights: (hour, wet) => mv.vehicleLight(hour, wet),
    playerScooter
  };
}
