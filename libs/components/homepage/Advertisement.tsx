import React from 'react';
import { Stack } from '@mui/material';

const Advertisement = () => {
	return (
		<Stack className={'video-frame'}>
			<video
				autoPlay
				muted
				loop
				playsInline
				preload="auto"
				style={{ width: '100%', height: '100%', objectFit: 'cover' }}
			>
				<source src="/video/Home%20Video%204.mp4" media="(min-width: 801px)" type="video/mp4" />
			</video>
		</Stack>
	);
};

export default Advertisement;
