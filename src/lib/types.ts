export type Easing =
  | "linear"
  | "easeIn"
  | "easeOut"
  | "easeInOut"
  | "backOut"
  | "bounce"
  | "elastic"
  | "expoOut"
  | "spring"
  | "quintInOut"
  | "hold";

export const EASINGS: Easing[] = ["linear", "easeIn", "easeOut", "easeInOut", "backOut", "bounce", "elastic", "expoOut", "spring", "quintInOut", "hold"];

export type AnimProp = "x" | "y" | "scale" | "rotation" | "opacity" | "width" | "height";
export const ANIM_PROPS: AnimProp[] = ["x", "y", "scale", "rotation", "opacity", "width", "height"];

export interface Keyframe {
  id: string;
  prop: AnimProp;
  /** seconds, relative to scene start */
  t: number;
  value: number;
  /** easing used when interpolating *into* this keyframe */
  easing: Easing;
}

export interface LayerBase {
  id: string;
  name: string;
  /** centre-origin position in project pixels */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  scale: number;
  visible: boolean;
  locked: boolean;
  /** clip range in seconds */
  start: number;
  end: number;
  keyframes: Keyframe[];
}

export interface TextLayer extends LayerBase {
  type: "text";
  text: string;
  fontFamily: string;
  fontSize: number;
  fontStyle: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  align: "left" | "center" | "right";
  glow: string;
  glowBlur: number;
  typewriter: boolean;
  /** if set, "#" in `text` is replaced with a number counting up to `countTo` */
  countTo: number;
}

export type ShapeKind = "rect" | "ellipse" | "ring" | "star" | "tri";
export interface ShapeLayer extends LayerBase {
  type: "shape";
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
  glass: boolean;
}

export interface ImageLayer extends LayerBase {
  type: "image";
  src: string;
}

export type ParticlePreset = "sparks" | "confetti" | "embers" | "snow" | "bubbles" | "pixels";
export interface ParticleLayer extends LayerBase {
  type: "particles";
  preset: ParticlePreset;
  count: number;
  color: string;
  color2: string;
  seed: number;
  size: number;
  speed: number;
  gravity: number;
  /** burst from the centre (true) or ambient emitter filling the layer box (false) */
  burst: boolean;
}

export type SkinModel = "steve" | "alex";
/** A normalised Minecraft skin (64x64 PNG data URL, or an HD multiple) plus its arm model. */
export interface SkinSpec {
  url: string;
  model: SkinModel;
  /** optional custom head image (single face); when absent the head is built from the skin */
  head?: string;
  name?: string;
}
export type SkinView = "front" | "side" | "iso" | "3d";
export type SkinPose = "none" | "idle" | "walk" | "wave";

export interface SkinLayer extends LayerBase {
  type: "skin";
  /** per-layer skin override (normalised data URL). "" = use the project / site skin */
  src: string;
  model: SkinModel;
  part: "head" | "full";
  view: SkinView;
  /** base yaw / pitch in degrees */
  yaw: number;
  pitch: number;
  /** continuous rotation, revolutions per second */
  spin: number;
  /** oscillating sway amplitude in degrees */
  sway: number;
  pose: SkinPose;
  light: boolean;
  shadow: boolean;
  /** rim-light colour ("" = off) */
  rim: string;
  /** render hat / jacket / sleeves / pants layers */
  overlay: boolean;
}

export interface ItemLayer extends LayerBase {
  type: "item";
  sprite: string;
  glow: string;
  /** revolutions per second around the vertical axis */
  spin: number;
}

export type Layer = TextLayer | ShapeLayer | ImageLayer | ParticleLayer | SkinLayer | ItemLayer;

export interface Background {
  kind: "solid" | "gradient" | "image" | "transparent";
  a: string;
  b: string;
  angle: number;
  src: string;
  grid: boolean;
}

export interface Scene {
  id: string;
  name: string;
  duration: number;
  background: Background;
  layers: Layer[]; // index 0 = back
}

export interface Asset {
  id: string;
  name: string;
  kind: "image" | "skin";
  src: string;
}

export interface Project {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  scenes: Scene[];
  assets: Asset[];
  /** skin used by every character layer without its own override */
  skin?: SkinSpec;
  templateId?: string;
  updatedAt: number;
}

export type ExportFormat = "mp4" | "webm" | "mov";
export type ExportResolution = "1080p" | "1440p" | "4k";
export interface ExportRequest {
  project: Project;
  format: ExportFormat;
  resolution: ExportResolution;
  fps: 24 | 30 | 60;
}
