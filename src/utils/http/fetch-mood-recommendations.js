import { BASE_URL, API_KEY } from '@utils/http/constants'

// Map emotions to TMDB genre IDs
const emotionToGenres = {
	happy: [16, 35, 10751], // Animation, Comedy, Family
	sad: [18, 10749], // Drama, Romance
	angry: [28, 53], // Action, Thriller
	surprised: [14, 9648], // Fantasy, Mystery
	fearful: [27, 53], // Horror, Thriller
	disgusted: [35, 16], // Comedy, Animation
	neutral: [12, 18], // Adventure, Drama
	excited: [28, 878, 12], // Action, Sci-Fi, Adventure
	calm: [10751, 10402, 18], // Family, Music, Drama
	anxious: [18, 10749], // Drama, Romance
	romantic: [10749, 18], // Romance, Drama
	energetic: [28, 878, 12], // Action, Sci-Fi, Adventure
}

export const fetchMoodRecommendations = async ({ signal, emotion, resourceType = 'movie' }) => {
	try {
		const genres = emotionToGenres[emotion] || [16, 35] // Default to Animation, Comedy
		const genreIds = genres.join(',')

		const endpoint = resourceType === 'movie' ? 'discover/movie' : 'discover/tv'
		
		// Fetch both movies and series
		const [moviesResponse, seriesResponse] = await Promise.all([
			fetch(
				`${BASE_URL}/discover/movie?with_watch_providers=337&with_genres=${genreIds}&watch_region=US&language=en-US&sort_by=popularity.desc&api_key=${API_KEY}`,
				{ signal }
			),
			fetch(
				`${BASE_URL}/discover/tv?with_watch_providers=337&with_genres=${genreIds}&watch_region=US&language=en-US&sort_by=popularity.desc&api_key=${API_KEY}`,
				{ signal }
			),
		])

		if (!moviesResponse.ok || !seriesResponse.ok) {
			throw new Error('Failed to fetch recommendations.')
		}

		const [moviesData, seriesData] = await Promise.all([
			moviesResponse.json(),
			seriesResponse.json(),
		])

		// Combine and filter results
		const allResults = [
			...moviesData.results
				.filter(item => item.poster_path && item.backdrop_path)
				.map(item => ({
					...item,
					media_type: 'movie',
					type: 'movie',
				})),
			...seriesData.results
				.filter(item => item.poster_path && item.backdrop_path)
				.map(item => ({
					...item,
					media_type: 'tv',
					type: 'series',
				})),
		]

		// Shuffle and limit to 12 recommendations
		const shuffled = allResults.sort(() => 0.5 - Math.random())
		return shuffled.slice(0, 12)
	} catch (error) {
		console.error('Error fetching mood recommendations:', error)
		return []
	}
}

