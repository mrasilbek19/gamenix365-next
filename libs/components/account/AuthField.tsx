import { TextField, TextFieldProps } from '@mui/material';
import { useId } from 'react';

export default function AuthField({ label, id, ...props }: TextFieldProps) {
	const generatedId = useId();
	const inputId = id ?? generatedId;

	return (
		<div className="auth-field">
			<label htmlFor={inputId}>{label}</label>
			<TextField id={inputId} fullWidth size="small" {...props} />
		</div>
	);
}
