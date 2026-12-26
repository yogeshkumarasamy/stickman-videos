import * as THREE from "three";

export type BreakTarget = "board0" | "board1" | "board2";

type Board = {
  id: BreakTarget;
  group: THREE.Group;
  intact: THREE.Mesh;
  broken: boolean;
  breakAt: number;
};

export class BoardSet {
  readonly group = new THREE.Group();
  private readonly boards: Board[] = [];

  constructor() {
    this.boards.push(this.makeBoard("board0", -0.85, 1.15, 0.95));
    this.boards.push(this.makeBoard("board1", 0.0, 1.55, 1.05));
    this.boards.push(this.makeBoard("board2", 0.9, 1.2, 0.95));
    this.group.visible = false;
  }

  private makeBoard(id: BreakTarget, x: number, y: number, z: number): Board {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.7 });
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, y, 0.06), standMat);
    postL.position.set(-0.28, y / 2, 0);
    const postR = postL.clone();
    postR.position.x = 0.28;
    const intact = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xc99558, roughness: 0.62 }),
    );
    intact.position.set(0, y, 0);
    intact.castShadow = true;
    intact.receiveShadow = true;
    group.add(postL, postR, intact);
    this.group.add(group);
    return { id, group, intact, broken: false, breakAt: 0 };
  }

  setVisible(v: boolean): void {
    this.group.visible = v;
  }

  breakBoard(id: BreakTarget, time: number): THREE.Vector3 | null {
    const board = this.boards.find((b) => b.id === id);
    if (!board || board.broken) return null;
    board.broken = true;
    board.breakAt = time;
    board.intact.visible = false;
    const world = new THREE.Vector3();
    board.intact.getWorldPosition(world);
    return world;
  }

  reset(): void {
    for (const board of this.boards) {
      board.broken = false;
      board.intact.visible = true;
    }
  }

  sync(time: number, breaks: Array<{ t: number; target: BreakTarget }>): THREE.Vector3[] {
    this.reset();
    const spawned: THREE.Vector3[] = [];
    for (const br of breaks) {
      if (time >= br.t) {
        const pos = this.breakBoard(br.target, br.t);
        if (pos) spawned.push(pos);
      }
    }
    this.group.visible = time >= 31.2 && time < 47.5;
    return spawned;
  }
}
