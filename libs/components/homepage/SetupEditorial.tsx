import React from 'react';
import { Stack, Box } from '@mui/material';
import Link from 'next/link';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const SetupEditorial = () => {
	return (
		<Stack className={'setup-editorial'}>
			<Stack className={'container'}>
				<Box component={'div'} className={'setup-image'}>
					<img
						src={'/img/homepage/setup.jpg'}
						alt={'Gaming setup with a monitor and controllers in purple lighting'}
						loading={'lazy'}
					/>
					<Stack className={'setup-copy'}>
						<span className={'section-label'}>BUILD YOUR SPACE</span>
						<h2>
							LEVEL UP
							<br />
							YOUR SETUP.
						</h2>
						<p>Find the equipment that makes every session yours.</p>
						<Link href={'/product'}>
							Explore Equipment <ArrowForwardIcon />
						</Link>
					</Stack>
				</Box>
			</Stack>
		</Stack>
	);
};

export default SetupEditorial;
