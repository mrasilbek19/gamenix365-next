import { TextField, TextFieldProps } from '@mui/material';
import { useId } from 'react';

export default function AuthField({ label, id, className, ...props }: TextFieldProps) {
	const generatedId = useId();
	const inputId = id ?? generatedId;

	return (
		<div className={className ? `auth-field ${className}` : 'auth-field'}>
			<label htmlFor={inputId}>{label}</label>
			<TextField id={inputId} fullWidth size="small" {...props} />
		</div>
	);
}
