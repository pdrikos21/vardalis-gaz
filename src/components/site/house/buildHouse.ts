/**
 * Το 3D σπίτι (κοινό για τη "Διαδρομή του αερίου" και τη θερμική κάμερα):
 * διώροφο, 10 x 8 μ., με πόρτα, παράθυρα, δίριχτη στέγη και καμινάδα.
 *
 * Τα υλικά τα δίνει όποιος το χρησιμοποιεί: η διαδρομή βάζει διάφανους
 * τοίχους σαν σχέδιο, η θερμική κάμερα "θερμοκρασίες". Το σπίτι
 * χωρίζεται σε δύο ομάδες: το ισόγειο και τον όροφο με τη στέγη (ώστε ο
 * όροφος να "σηκώνεται" στη διαδρομή). Οι συντεταγμένες είναι σε μέτρα,
 * με το κέντρο του σπιτιού στο (0, 0, 0) και την πρόσοψη προς το +z.
 */
import {
  BoxGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  LineSegments,
  type Material,
  Mesh,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three'

/** Τα υλικά κάθε μέρους του σπιτιού. */
export interface HouseMaterials {
  floor: Material
  slab: Material
  wall: Material
  upperWall: Material
  roof: Material
  glass: Material
  line: Material
  upperLine: Material
}

export interface HouseParts {
  /** Το ισόγειο (μένει πάντα στη θέση του). */
  house: Group
  /** Ο όροφος με την πλάκα, τη στέγη και την καμινάδα. */
  upper: Group
  /** Η καμινάδα (π.χ. για άλλο υλικό) και η κορυφή της (στις συντεταγμένες του ορόφου). */
  chimney: Mesh
  chimneyTop: Vector3
}

/** Ένα άνοιγμα σε τοίχο: x, y (κάτω αριστερή γωνία), πλάτος, ύψος. */
type Hole = [number, number, number, number]

/** Ένας τοίχος με ανοίγματα (παράθυρα, πόρτα), πάχους 0,2 μ. */
function wallGeometry(width: number, height: number, holes: Hole[] = []): ExtrudeGeometry {
  const shape = new Shape()
  shape.moveTo(0, 0)
  shape.lineTo(width, 0)
  shape.lineTo(width, height)
  shape.lineTo(0, height)
  shape.lineTo(0, 0)
  for (const [x, y, w, h] of holes) {
    const hole = new Path()
    hole.moveTo(x, y)
    hole.lineTo(x + w, y)
    hole.lineTo(x + w, y + h)
    hole.lineTo(x, y + h)
    hole.lineTo(x, y)
    shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false })
}

export function buildHouse(materials: HouseMaterials): HouseParts {
  const house = new Group()
  const upper = new Group()

  /** Ένα κομμάτι με περίγραμμα σαν σχέδιο (γραμμές στις ακμές). */
  const outlined = (mesh: Mesh, lines: Material): Mesh => {
    mesh.add(new LineSegments(new EdgesGeometry(mesh.geometry, 20), lines))
    return mesh
  }

  // Δάπεδα: ισόγειο, και η πλάκα του ορόφου (πάει με τον όροφο).
  const groundFloor = outlined(
    new Mesh(new BoxGeometry(10, 0.1, 8), materials.floor),
    materials.line,
  )
  groundFloor.position.set(0, 0.05, 0)
  house.add(groundFloor)
  const slab = outlined(
    new Mesh(new BoxGeometry(10.2, 0.2, 8.2), materials.slab),
    materials.upperLine,
  )
  slab.position.set(0, 3.0, 0)
  upper.add(slab)

  /**
   * Ένας τοίχος στη θέση του, με περίγραμμα, και τζάμι σε κάθε παράθυρο
   * (όχι στην πόρτα). Τα τζάμια είναι "παιδιά" του τοίχου: γυρίζουν και
   * σηκώνονται μαζί του.
   */
  const addWall = (
    width: number,
    height: number,
    holes: Hole[],
    position: [number, number, number],
    rotationY: number,
    floor: 'ground' | 'upper',
  ) => {
    const isUpper = floor === 'upper'
    const wall = outlined(
      new Mesh(wallGeometry(width, height, holes), isUpper ? materials.upperWall : materials.wall),
      isUpper ? materials.upperLine : materials.line,
    )
    wall.position.set(...position)
    wall.rotation.y = rotationY
    for (const [x, y, w, h] of holes) {
      if (h >= 2) continue
      const pane = new Mesh(new PlaneGeometry(w, h), materials.glass)
      pane.position.set(x + w / 2, y + h / 2, 0.1)
      wall.add(pane)
    }
    ;(isUpper ? upper : house).add(wall)
  }

  // Πρόσοψη (προς τον δρόμο): πόρτα και παράθυρα, ισόγειο και όροφος.
  addWall(
    10,
    3.1,
    [
      [1.2, 0.9, 1.6, 1.3],
      [4.2, 0, 1.1, 2.2],
      [7.2, 0.9, 1.6, 1.3],
    ],
    [-5, 0, 3.8],
    0,
    'ground',
  )
  addWall(
    10,
    3,
    [
      [1.2, 0.9, 1.6, 1.3],
      [4.4, 0.9, 1.2, 1.3],
      [7.2, 0.9, 1.6, 1.3],
    ],
    [-5, 3.1, 3.8],
    0,
    'upper',
  )
  // Πίσω τοίχος και πλαϊνοί: ένα κομμάτι για το ισόγειο, ένα για τον όροφο.
  addWall(10, 3.1, [], [-5, 0, -4], 0, 'ground')
  addWall(
    10,
    3,
    [
      [1.4, 0.9, 1.6, 1.2],
      [7.0, 0.9, 1.6, 1.2],
    ],
    [-5, 3.1, -4],
    0,
    'upper',
  )
  addWall(8, 3.1, [[3.2, 0.9, 1.6, 1.3]], [-5, 0, 4], Math.PI / 2, 'ground')
  addWall(8, 3, [], [-5, 3.1, 4], Math.PI / 2, 'upper')
  addWall(8, 3.1, [], [4.8, 0, 4], Math.PI / 2, 'ground')
  addWall(8, 3, [[3.2, 0.9, 1.6, 1.3]], [4.8, 3.1, 4], Math.PI / 2, 'upper')
  // Εσωτερικοί τοίχοι: δωμάτια ισογείου και ορόφου.
  addWall(5.5, 3, [], [0.4, 0, -4], -Math.PI / 2, 'ground')
  addWall(8, 2.9, [], [0, 3.2, -4], -Math.PI / 2, 'upper')

  // Στέγη (δίριχτη) με τα αετώματα.
  const roofSlope = Math.hypot(4.4, 2.1)
  for (const side of [1, -1]) {
    const roof = outlined(
      new Mesh(new PlaneGeometry(10, roofSlope), materials.roof),
      materials.upperLine,
    )
    roof.position.set(0, 6.1 + 1.05, side * 2.2)
    // Η "κάτω" άκρη της πλάκας στην υδρορροή, η "πάνω" στον κορφιά.
    roof.rotation.x = Math.atan2(-side * 4.4, 2.1)
    upper.add(roof)
  }
  const gable = new Shape()
  gable.moveTo(-4, 0)
  gable.lineTo(4, 0)
  gable.lineTo(0, 2.1)
  gable.lineTo(-4, 0)
  for (const x of [-5, 5]) {
    const end = outlined(new Mesh(new ShapeGeometry(gable), materials.roof), materials.upperLine)
    end.position.set(x, 6.1, 0)
    end.rotation.y = Math.PI / 2
    upper.add(end)
  }

  // Η καμινάδα του λέβητα, στην πίσω πλευρά της στέγης (πάνω από τον λέβητα).
  const chimney = outlined(
    new Mesh(new BoxGeometry(0.6, 1.8, 0.6), materials.roof),
    materials.upperLine,
  )
  chimney.position.set(-3.6, 7.4, -2.6)
  upper.add(chimney)
  const chimneyTop = new Vector3(-3.6, 8.3, -2.6)

  return { house, upper, chimney, chimneyTop }
}
