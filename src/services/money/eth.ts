import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export function addEth(...values: string[]): string {
  return values.reduce((total, value) => total.plus(value), new Decimal(0)).toString();
}

export function multiplyEth(unitPrice: string, quantity: number): string {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("A quantidade deve ser um inteiro não negativo.");
  }
  return new Decimal(unitPrice).mul(quantity).toString();
}
