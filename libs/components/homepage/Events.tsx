import React from 'react';
import { Alert, Stack, Box, Typography } from '@mui/material';
import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { GET_EVENTS } from '../../../apollo/user/query';
import { GamingEvent } from '../../types/event/event';
import { EventStatus, EventType } from '../../enums/event.enum';
import { imageUrl } from '../../uploads';
import useDeviceDetect from '../../hooks/useDeviceDetect';

const EventCard = ({ event }: { event: GamingEvent }) => {
	return (
		<Stack
			component={Link}
			href={{ pathname: '/events/detail', query: { id: event._id } }}
			className="event-card"
			sx={{ whiteSpace: 'normal' }}
			style={{
				backgroundImage: `url(${imageUrl(event.eventImage)})`,
				backgroundSize: 'cover',
				backgroundPosition: 'center',
				backgroundRepeat: 'no-repeat',
			}}
		>
			<Box component={'div'} className={'info'}>
				<strong>{event.eventType === EventType.TOURNAMENT ? 'Tournament' : 'Giveaway'}</strong>
				<span>{event.eventTitle}</span>
				<span>
					<time dateTime={event.eventDate}>
						{new Date(event.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
					</time>
				</span>
			</Box>
			<Box component={'div'} className={'more'}>
				<span>{event.eventDesc}</span>
			</Box>
		</Stack>
	);
};

const Events = () => {
	const device = useDeviceDetect();

	/** APOLLO REQUESTS **/
	const { data, loading, error } = useQuery(GET_EVENTS, {
		variables: {
			input: {
				page: 1,
				limit: 4,
				sort: 'eventDate',
				direction: 'ASC',
				search: { eventStatus: EventStatus.PROCESS },
			},
		},
		fetchPolicy: 'network-only',
	});
	const events: GamingEvent[] = data?.getEvents?.list ?? [];

	if (device === 'mobile') {
		return null;
	} else {
		return (
			<Stack className={'events'}>
				<Stack className={'container'}>
					<Stack className={'info-box'}>
						<Box component={'div'} className={'left'}>
							<span className={'white'}>Events</span>
							<p className={'white'}>Events waiting your attention!</p>
						</Box>
						<Box component={'div'} className={'right'}>
							<Link href={'/events'} className={'more-box'}>
								<span>View All Events</span>
								<img src="/img/icons/rightup.svg" alt="" />
							</Link>
						</Box>
					</Stack>
					<Stack className={'card-wrapper'}>
						{loading ? (
							<Typography role="status">Loading events...</Typography>
						) : error ? (
							<Alert severity="error">{error.message}</Alert>
						) : events.length === 0 ? (
							<Typography>No public events available yet.</Typography>
						) : (
							events.map((event: GamingEvent) => {
								return <EventCard event={event} key={event._id} />;
							})
						)}
					</Stack>
				</Stack>
			</Stack>
		);
	}
};

export default Events;
