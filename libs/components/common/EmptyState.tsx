import React from 'react';
import { Button, Stack, Typography } from '@mui/material';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';

export default function EmptyState({
	title,
	description,
	actionLabel,
	href,
	onAction,
}: {
	title: string;
	description?: string;
	actionLabel?: string;
	href?: string;
	onAction?: () => void;
}) {
	const { t } = useTranslation('common');
	return (
		<Stack className="gamenix-empty-state" role="status">
			<Typography component="h3">{t(title)}</Typography>
			{description && <Typography>{t(description)}</Typography>}
			{actionLabel &&
				(href ? (
					<Button component={Link} href={href} onClick={onAction}>
						{t(actionLabel)}
					</Button>
				) : (
					<Button onClick={onAction}>{t(actionLabel)}</Button>
				))}
		</Stack>
	);
}
