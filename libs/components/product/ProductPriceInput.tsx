import { useState } from 'react';
import { normalizeNumericInput } from '../../numericInput';
import { MAX_PRODUCT_FILTER_PRICE } from '../../productPrices';

export default function ProductPriceInput({
	value,
	onValueChange,
	placeholder,
	min = 0,
	max = MAX_PRODUCT_FILTER_PRICE,
	'aria-label': label,
}: {
	value?: number;
	onValueChange: (value: string) => void;
	placeholder: string;
	min?: number;
	max?: number;
	'aria-label': string;
}) {
	const [draft, setDraft] = useState<string>();

	return (
		<input
			type="number"
			inputMode="numeric"
			aria-label={label}
			placeholder={placeholder}
			min={min}
			max={max}
			step={1}
			value={draft ?? String(value ?? '')}
			onChange={({ currentTarget }) => {
				const next = normalizeNumericInput(currentTarget.value);
				setDraft(next);
				if (currentTarget.validity.valid) onValueChange(next);
			}}
			onBlur={() => setDraft(undefined)}
		/>
	);
}
