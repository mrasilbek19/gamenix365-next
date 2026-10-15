import { formatDate } from '../../date';
import { useRouter } from 'next/router';
import EmptyState from '../common/EmptyState';
import React from 'react';
import { Alert, Stack, Box, Typography } from '@mui/material';
import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { GET_EVENTS } from '../../../apollo/user/query';
import { GamingEvent } from '../../types/event/event';
import { EventStatus, EventType } from '../../enums/event.enum';
import { imageUrl } from '../../uploads';

const EventCard = ({ event }: { event: GamingEvent }) => {
	const router = useRouter();
	return (
		<Stack component={Link} href={{ pathname: '/events/detail', query: { id: event._id } }} className={'event-card'}>
			<Box component={'div'} className={'event-image'}>
				<img src={imageUrl(event.eventImage)} alt={event.eventTitle} loading={'lazy'} />
			</Box>
			<Stack className={'event-copy'}>
				<span className={'event-type'}>{event.eventType === EventType.TOURNAMENT ? 'Tournament' : 'Giveaway'}</span>
				<h3>{event.eventTitle}</h3>
				<time dateTime={event.eventDate}>
					{formatDate(event.eventDate, router.locale)}
				</time>
				<p>{event.eventDesc}</p>
			</Stack>
		</Stack>
	);
};

const Events = () => {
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

	return (
		<Stack className={'events'}>
			<Stack className={'container'}>
				<Stack className={'info-box'}>
					<Box component={'div'} className={'left'}>
						<span className={'section-label'}>BE PART OF THE GAME</span>
						<h2>Gaming Events</h2>
						<p>Tournaments, giveaways and a community that plays together.</p>
					</Box>
					<Link href={'/events'} className={'view-all'}>
						View All Events →
					</Link>
				</Stack>
				<Stack className={'card-wrapper'}>
					{loading ? (
						<Typography role="status">Loading events...</Typography>
					) : error ? (
						<Alert severity="error">{error.message}</Alert>
					) : events.length === 0 ? (
						<EmptyState title="No public events available yet." description="Check back for upcoming gaming events." actionLabel="View all events" href="/events" />
					) : (
						events.map((event: GamingEvent) => {
							return <EventCard event={event} key={event._id} />;
						})
					)}
				</Stack>
			</Stack>
		</Stack>
	);
};

export default Events;
