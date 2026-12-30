import { Delete, X } from 'lucide-react';
import React, { useState } from 'react';

interface CBTCalculatorProps {
  onClose: () => void;
}

export const CBTCalculator: React.FC<CBTCalculatorProps> = ({ onClose }) => {
  const [display, setDisplay] = useState('0');
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  const compute = (a: number, b: number, op: string): number => {
    switch (op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const formatResult = (num: number): string => {
    if (!Number.isFinite(num)) return 'Error';
    const rounded = Math.round(num * 1e9) / 1e9;
    return String(rounded).slice(0, 14);
  };

  const inputDigit = (digit: string) => {
    if (display === 'Error') {
      setDisplay(digit);
      setWaitingForOperand(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : (display + digit).slice(0, 14));
    }
  };

  const inputDecimal = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperator = (nextOp: string) => {
    const val = parseFloat(display);
    if (Number.isNaN(val)) return;

    if (accumulator === null) {
      setAccumulator(val);
    } else if (operator && !waitingForOperand) {
      const result = compute(accumulator, val, operator);
      setAccumulator(Number.isFinite(result) ? result : null);
      setDisplay(formatResult(result));
    }
    setOperator(nextOp);
    setWaitingForOperand(true);
  };

  const handleEquals = () => {
    if (operator === null || accumulator === null) return;
    const val = parseFloat(display);
    const result = compute(accumulator, val, operator);
    setDisplay(formatResult(result));
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const handleBackspace = () => {
    if (waitingForOperand || display === 'Error') return;
    setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  };

  const handleSqrt = () => {
    const val = parseFloat(display);
    setDisplay(val < 0 ? 'Error' : formatResult(Math.sqrt(val)));
    setWaitingForOperand(true);
  };

  const handleSquare = () => {
    const val = parseFloat(display);
    setDisplay(formatResult(val * val));
    setWaitingForOperand(true);
  };

  const handlePercent = () => {
    const val = parseFloat(display);
    setDisplay(formatResult(val / 100));
    setWaitingForOperand(true);
  };

  const btnBase =
    'rs-focus min-h-[44px] rounded-lg font-mono text-sm font-semibold transition-colors duration-100';

  return (
    <div
      className="fixed bottom-20 right-4 z-40 w-[280px] rounded-2xl border border-[#E5E3DC] bg-white p-3.5 shadow-xl"
      role="dialog"
      aria-label="On-screen CBT calculator"
    >
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E3DC]">
        <span className="text-xs font-semibold text-[#111827]">CBT Calculator</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          className="rs-focus min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#4B5563] hover:bg-[#FAF9F6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="rounded-lg bg-[#111827] px-3 py-2.5 text-right mb-3">
        <div className="h-4 font-mono text-[11px] text-white/60 tabular-nums">
          {accumulator !== null && operator ? `${formatResult(accumulator)} ${operator}` : ''}
        </div>
        <div className="font-mono text-xl font-semibold text-white tabular-nums truncate">
          {display}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <button type="button" onClick={handleClear} className={`${btnBase} bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]`}>
          C
        </button>
        <button type="button" onClick={handleSqrt} className={`${btnBase} bg-[#FAF9F6] text-[#111827] hover:bg-[#EEF2FF]`}>
          √x
        </button>
        <button type="button" onClick={handleSquare} className={`${btnBase} bg-[#FAF9F6] text-[#111827] hover:bg-[#EEF2FF]`}>
          x²
        </button>
        <button type="button" onClick={handleBackspace} aria-label="Backspace" className={`${btnBase} bg-[#FAF9F6] text-[#111827] hover:bg-[#EEF2FF] flex items-center justify-center`}>
          <Delete className="h-4 w-4" />
        </button>

        {['7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} border border-[#E5E3DC] bg-white text-[#111827] hover:bg-[#FAF9F6]`}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('÷')} className={`${btnBase} bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF]`}>
          ÷
        </button>

        {['4', '5', '6'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} border border-[#E5E3DC] bg-white text-[#111827] hover:bg-[#FAF9F6]`}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('×')} className={`${btnBase} bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF]`}>
          ×
        </button>

        {['1', '2', '3'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} border border-[#E5E3DC] bg-white text-[#111827] hover:bg-[#FAF9F6]`}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('-')} className={`${btnBase} bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF]`}>
          −
        </button>

        <button type="button" onClick={() => inputDigit('0')} className={`${btnBase} border border-[#E5E3DC] bg-white text-[#111827] hover:bg-[#FAF9F6]`}>
          0
        </button>
        <button type="button" onClick={inputDecimal} className={`${btnBase} border border-[#E5E3DC] bg-white text-[#111827] hover:bg-[#FAF9F6]`}>
          .
        </button>
        <button type="button" onClick={handlePercent} className={`${btnBase} bg-[#FAF9F6] text-[#111827] hover:bg-[#EEF2FF]`}>
          %
        </button>
        <button type="button" onClick={() => handleOperator('+')} className={`${btnBase} bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF]`}>
          +
        </button>

        <button
          type="button"
          onClick={handleEquals}
          className={`${btnBase} col-span-4 bg-[#4F46E5] text-white hover:bg-[#4338CA] mt-0.5`}
        >
          =
        </button>
      </div>
    </div>
  );
};
