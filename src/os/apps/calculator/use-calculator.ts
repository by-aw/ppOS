import { useReducer } from 'react'
import { calculatorReducer, formatExpression, initialState } from './calculator'

export function useCalculator() {
    const [state, dispatch] = useReducer(calculatorReducer, initialState)
    return { expression: formatExpression(state), previous: state.previous, dispatch }
}
