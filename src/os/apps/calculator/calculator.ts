export type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

export type Operator = "add" | "subtract" | "multiply" | "divide";

export type CalculatorAction =
  | { type: "digit"; digit: Digit }
  | { type: "decimal" }
  | { type: "operator"; operator: Operator }
  | { type: "equals" }
  | { type: "delete" }
  | { type: "clear" };

export interface CalculatorState {
  operands: readonly string[];
  operators: readonly Operator[];
  entry: string;
  overwrite: boolean;
  previous: string | null;
}

export const ERROR_TEXT = "Error";

const MAX_DIGITS = 9;
const ZERO = "0";
const DECIMAL_POINT = ".";
const NEGATIVE_SIGN = "-";

const symbols: Record<Operator, string> = {
  add: "+",
  subtract: "-",
  multiply: "×",
  divide: "÷",
};

const operations: Record<Operator, (a: number, b: number) => number> = {
  add: (a, b) => a + b,
  subtract: (a, b) => a - b,
  multiply: (a, b) => a * b,
  divide: (a, b) => a / b,
};

const isMultiplicative = (operator: Operator) => operator === "multiply" || operator === "divide";

export const resetState: CalculatorState = {
  operands: [],
  operators: [],
  entry: ZERO,
  overwrite: false,
  previous: null,
};

export const initialState: CalculatorState = { ...resetState, entry: "10", overwrite: true };

function countDigits(value: string): number {
  return value.replace(/\D/g, "").length;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return ERROR_TEXT;
  for (let precision = MAX_DIGITS; precision > 0; precision--) {
    const plain = String(Number(value.toPrecision(precision)));
    if (!plain.includes("e") && countDigits(plain) <= MAX_DIGITS) return plain;
  }
  return value.toExponential(MAX_DIGITS - 6).replace(/\.?0+e/, "e");
}

function evaluate(operands: readonly number[], operators: readonly Operator[]): number {
  const terms = [operands[0]];
  const additive: Operator[] = [];
  operators.forEach((operator, index) => {
    const operand = operands[index + 1];
    if (isMultiplicative(operator)) {
      terms[terms.length - 1] = operations[operator](terms[terms.length - 1], operand);
    } else {
      additive.push(operator);
      terms.push(operand);
    }
  });
  return additive.reduce((total, operator, index) => operations[operator](total, terms[index + 1]), terms[0]);
}

export function formatExpression({ operands, operators, entry }: CalculatorState): string {
  return operands.map((operand, index) => operand + symbols[operators[index]]).join("") + entry;
}

function appendToEntry(state: CalculatorState, value: string): CalculatorState {
  const base = state.overwrite ? { ...resetState, entry: "" } : state;
  const { entry } = base;
  if (value === DECIMAL_POINT && entry.includes(DECIMAL_POINT)) return state;
  if (countDigits(entry) >= MAX_DIGITS) return state;
  if (entry === "" || (entry === ZERO && value !== DECIMAL_POINT)) {
    return { ...base, entry: value === DECIMAL_POINT ? ZERO + value : value };
  }
  return { ...base, entry: entry + value };
}

function applyOperator(state: CalculatorState, operator: Operator): CalculatorState {
  if (state.entry === "" && state.operators.length > 0) {
    return { ...state, operators: [...state.operators.slice(0, -1), operator] };
  }
  return {
    operands: [...state.operands, state.entry],
    operators: [...state.operators, operator],
    entry: "",
    overwrite: false,
    previous: null,
  };
}

function deleteFromEntry(state: CalculatorState): CalculatorState {
  if (state.overwrite) return state;
  if (state.entry === "") {
    if (state.operators.length === 0) return state;
    return {
      ...state,
      operands: state.operands.slice(0, -1),
      operators: state.operators.slice(0, -1),
      entry: state.operands[state.operands.length - 1],
    };
  }
  const entry = state.entry.slice(0, -1);
  const trimmed = entry === NEGATIVE_SIGN ? "" : entry;
  return { ...state, entry: trimmed === "" && state.operators.length === 0 ? ZERO : trimmed };
}

function equals(state: CalculatorState): CalculatorState {
  if (state.operators.length === 0) return state;
  const complete = state.entry === "";
  const operands = complete ? state.operands : [...state.operands, state.entry];
  const operators = complete ? state.operators.slice(0, -1) : state.operators;
  const previous = formatExpression({ ...state, operands: operands.slice(0, -1), operators, entry: operands[operands.length - 1] });
  const result = evaluate(operands.map(Number), operators);
  return { ...resetState, entry: formatNumber(result), overwrite: true, previous };
}

export function calculatorReducer(state: CalculatorState, action: CalculatorAction): CalculatorState {
  const base = state.entry === ERROR_TEXT ? resetState : state;

  switch (action.type) {
    case "digit":
      return appendToEntry(base, action.digit);
    case "decimal":
      return appendToEntry(base, DECIMAL_POINT);
    case "delete":
      return deleteFromEntry(base);
    case "clear":
      return resetState;
    case "operator":
      return applyOperator(base, action.operator);
    case "equals":
      return equals(base);
  }
}
