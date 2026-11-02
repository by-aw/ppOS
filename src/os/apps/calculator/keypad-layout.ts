import deleteIcon from "./assets/icons/delete.svg";
import decimalIcon from "./assets/icons/decimal.svg";
import divideIcon from "./assets/icons/divide.svg";
import equalIcon from "./assets/icons/equal.svg";
import minusIcon from "./assets/icons/minus.svg";
import multiplyIcon from "./assets/icons/multiply.svg";
import plusIcon from "./assets/icons/plus.svg";
import digitLeftGloss from "./assets/keys/digit-left-gloss.svg";
import digitLeftShell from "./assets/keys/digit-left-shell.svg";
import digitMiddleGloss from "./assets/keys/digit-middle-gloss.svg";
import digitMiddleShell from "./assets/keys/digit-middle-shell.svg";
import digitRightGloss from "./assets/keys/digit-right-gloss.svg";
import digitRightShell from "./assets/keys/digit-right-shell.svg";
import equalsGloss from "./assets/keys/equals-gloss.svg";
import equalsShell from "./assets/keys/equals-shell.svg";
import operatorInnerGloss from "./assets/keys/operator-inner-gloss.svg";
import operatorInnerShell from "./assets/keys/operator-inner-shell.svg";
import operatorOuterGloss from "./assets/keys/operator-outer-gloss.svg";
import operatorOuterShell from "./assets/keys/operator-outer-shell.svg";
import operatorSmallGloss from "./assets/keys/operator-small-gloss.svg";
import operatorSmallShell from "./assets/keys/operator-small-shell.svg";
import type { CalculatorAction, Digit } from "./calculator";

export interface ImageLayer {
  kind: "image";
  src: string;
  x: number;
  y: number;
}

export interface TextLayer {
  kind: "text";
  text: string;
  font: "digit" | "clear";
  centerX: number;
  y: number;
}

export type KeyLayer = ImageLayer | TextLayer;

export interface Circle {
  cx: number;
  cy: number;
  r: number;
}

export interface KeySpec {
  id: string;
  label: string;
  action: CalculatorAction;
  x: number;
  y: number;
  width: number;
  height: number;
  face: Circle;
  layers: readonly KeyLayer[];
}

interface Skin {
  face: Circle;
  layers: readonly [shell: ImageLayer, gloss: ImageLayer];
}

const KEY_HEIGHT = 69.978;
const SHELL_Y = -0.111;
const GLOSS_Y = -3.887;
const DIGIT_TOP = 22.215;

const image = (src: string, x: number, y: number): ImageLayer => ({ kind: "image", src, x, y });

const circle = (shellX: number, shellY: number, cx: number, cy: number, r: number): Circle => ({
  cx: shellX + cx,
  cy: shellY + cy,
  r,
});

const skin = (
  shell: string,
  shellX: number,
  gloss: string,
  glossX: number,
  [cx, cy, r]: readonly [number, number, number],
): Skin => ({
  face: circle(shellX, SHELL_Y, cx, cy, r),
  layers: [image(shell, shellX, SHELL_Y), image(gloss, glossX, GLOSS_Y)],
});

const skins = {
  digitLeft: skin(digitLeftShell, -6.865, digitLeftGloss, 5.869, [41.2834, 34.6189, 28.954]),
  digitMiddle: skin(digitMiddleShell, -6.851, digitMiddleGloss, 5.907, [41.3532, 34.6887, 29.0238]),
  digitRight: skin(digitRightShell, -6.886, digitRightGloss, 5.821, [41.1791, 34.5145, 28.8497]),
  operatorInner: skin(operatorInnerShell, -6.929, operatorInnerGloss, 5.7, [40.9326, 34.268, 28.6032]),
  operatorOuter: skin(operatorOuterShell, -6.869, operatorOuterGloss, 5.858, [41.2538, 34.5893, 28.9244]),
} as const;

type SkinName = keyof typeof skins;

const keyWidths: Record<SkinName, number> = {
  digitLeft: 68.834,
  digitMiddle: 69,
  digitRight: 68.586,
  operatorInner: 68,
  operatorOuter: 68.764,
};

const digitKey = (digit: Digit, skinName: SkinName, x: number, y: number, centerX: number): KeySpec => ({
  id: digit,
  label: digit,
  action: { type: "digit", digit },
  x,
  y,
  width: keyWidths[skinName],
  height: KEY_HEIGHT,
  face: skins[skinName].face,
  layers: [...skins[skinName].layers, { kind: "text", text: digit, font: "digit", centerX, y: DIGIT_TOP }],
});

const iconKey = (
  id: string,
  label: string,
  action: CalculatorAction,
  skinName: SkinName,
  x: number,
  y: number,
  icon: ImageLayer,
): KeySpec => ({
  id,
  label,
  action,
  x,
  y,
  width: keyWidths[skinName],
  height: KEY_HEIGHT,
  face: skins[skinName].face,
  layers: [...skins[skinName].layers, icon],
});

export const keys: readonly KeySpec[] = [
  digitKey("1", "digitLeft", 26.498, 357.31, 34.537),
  digitKey("4", "digitLeft", 26.498, 440.288, 34.537),
  digitKey("7", "digitLeft", 26.498, 523.265, 34.037),
  digitKey("2", "digitMiddle", 96.105, 396.343, 34.094),
  {
    id: "decimal",
    label: "Decimal point",
    action: { type: "decimal" },
    x: 245.5,
    y: 344.31,
    width: 44,
    height: 48,
    face: circle(-8.836, SHELL_Y, 30.8373, 24.1728, 18.5079),
    layers: [
      image(operatorSmallShell, -8.836, SHELL_Y),
      image(operatorSmallGloss, 0.746, -5.283),
      image(decimalIcon, 18.297, 20.205),
    ],
  },
  digitKey("5", "digitMiddle", 96.105, 479.321, 34.094),
  digitKey("3", "digitRight", 165.105, 357.31, 33.95),
  digitKey("6", "digitRight", 165.105, 440.288, 33.95),
  digitKey("9", "digitRight", 165.105, 523.265, 34.45),
  digitKey("0", "digitRight", 165.5, 606.31, 34.449),
  iconKey("delete", "Delete", { type: "delete" }, "operatorInner", 233.691, 398.843, image(deleteIcon, 18.145, 22.291)),
  iconKey("divide", "Divide", { type: "operator", operator: "divide" }, "operatorInner", 233.691, 481.821, image(divideIcon, 20.914, 22.694)),
  iconKey("subtract", "Subtract", { type: "operator", operator: "subtract" }, "operatorInner", 227, 558.31, image(minusIcon, 20.914, 32.322)),
  digitKey("8", "digitMiddle", 103, 558.31, 34.594),
  {
    id: "clear",
    label: "All clear",
    action: { type: "clear" },
    x: 301.693,
    y: 357.31,
    width: keyWidths.operatorOuter,
    height: KEY_HEIGHT,
    face: skins.operatorOuter.face,
    layers: [...skins.operatorOuter.layers, { kind: "text", text: "AC", font: "clear", centerX: 34.514, y: 24.215 }],
  },
  iconKey("multiply", "Multiply", { type: "operator", operator: "multiply" }, "operatorOuter", 301.693, 440.288, image(multiplyIcon, 24.565, 24.91)),
  iconKey("add", "Add", { type: "operator", operator: "add" }, "operatorOuter", 301.693, 523.265, image(plusIcon, 22.948, 22.778)),
  {
    id: "equals",
    label: "Equals",
    action: { type: "equals" },
    x: 290.891,
    y: 608.31,
    width: 68.609,
    height: 68.609,
    face: circle(-12.328, -5.665, 46.634, 39.9695, 34.3046),
    layers: [image(equalsShell, -12.328, -5.665), image(equalIcon, 22.25, 26.805), image(equalsGloss, 2.023, -7.709)],
  },
];
