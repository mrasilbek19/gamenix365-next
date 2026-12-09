export function normalizeNumericInput(value: string) {
	return value.replace(/^(-?)0+(?=\d)/, '$1');
}

export function parseNumericInput(value: string) {
	return value.trim() === '' ? NaN : Number(value);
}
