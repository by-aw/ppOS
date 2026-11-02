import type { ComponentType } from 'react'
import type { AppIconId } from '../icons/types'
import CalculatorApp from './calculator/calculator-app'

export const APPS: Partial<Record<AppIconId, ComponentType>> = {
    calculator: CalculatorApp,
}
