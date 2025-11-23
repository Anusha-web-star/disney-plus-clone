import { useState, useRef, useEffect } from 'react'
import styled from 'styled-components'
import { motion, AnimatePresence } from 'framer-motion'
import { fetchMoodRecommendations } from '@utils/http/fetch-mood-recommendations'

const FaceDetectionContainer = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 2rem;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	min-height: 100vh;
	color: white;
`

const Button = styled(motion.button)`
	padding: 12px 24px;
	border: none;
	border-radius: 12px;
	font-size: 16px;
	font-weight: 600;
	cursor: pointer;
	background: ${props => props.variant === 'primary' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)'};
	color: white;
	backdrop-filter: blur(10px);
	border: 2px solid rgba(255, 255, 255, 0.3);
	transition: all 0.3s ease;

	&:hover {
		background: rgba(255, 255, 255, 0.3);
		transform: translateY(-2px);
	}
`

const EmotionDisplay = styled(motion.div)`
	background: rgba(255, 255, 255, 0.15);
	backdrop-filter: blur(10px);
	border-radius: 20px;
	padding: 2rem;
	margin-bottom: 2rem;
	width: 100%;
	max-width: 640px;
	border: 2px solid rgba(255, 255, 255, 0.2);
`

const EmotionTitle = styled.h2`
	font-size: 2rem;
	margin-bottom: 1rem;
	text-align: center;
`

const EmotionValue = styled.div`
	font-size: 3rem;
	font-weight: bold;
	text-align: center;
	margin: 1rem 0;
	text-transform: uppercase;
	letter-spacing: 2px;
`

const RecommendationsContainer = styled(motion.div)`
	width: 100%;
	max-width: 1200px;
`

const RecommendationsTitle = styled.h2`
	font-size: 2rem;
	margin-bottom: 1.5rem;
	text-align: center;
`

const RecommendationsGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
	gap: 1.5rem;
	margin-top: 1rem;
`

const RecommendationCard = styled(motion.div)`
	background: rgba(255, 255, 255, 0.1);
	backdrop-filter: blur(10px);
	border-radius: 15px;
	padding: 1rem;
	cursor: pointer;
	border: 2px solid rgba(255, 255, 255, 0.2);
	transition: all 0.3s ease;

	&:hover {
		background: rgba(255, 255, 255, 0.2);
		transform: translateY(-5px);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
	}
`

const RecommendationImage = styled.div`
	width: 100%;
	aspect-ratio: 16/9;
	background: ${props => props.bgColor || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
	border-radius: 10px;
	margin-bottom: 0.5rem;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 3rem;
	position: relative;
	overflow: hidden;
	background-image: ${props => props.posterPath ? `url(https://image.tmdb.org/t/p/w500${props.posterPath})` : 'none'};
	background-size: cover;
	background-position: center;
	
	&::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: ${props => props.posterPath ? 'linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.5) 100%)' : 'linear-gradient(135deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.3) 100%)'};
	}
	
	& > span {
		position: relative;
		z-index: 1;
	}
`

const RecommendationTitle = styled.h3`
	font-size: 1rem;
	margin: 0.5rem 0;
	text-align: center;
	font-weight: 600;
`

const RecommendationDescription = styled.p`
	font-size: 0.85rem;
	text-align: center;
	opacity: 0.8;
	margin-top: 0.25rem;
	line-height: 1.4;
`

const LoadingText = styled.div`
	text-align: center;
	font-size: 1.2rem;
	margin: 2rem 0;
`


const MoodSelectorContainer = styled.div`
	width: 100%;
	max-width: 800px;
	background: rgba(255, 255, 255, 0.1);
	backdrop-filter: blur(10px);
	border-radius: 20px;
	padding: 2rem;
	margin-bottom: 2rem;
	border: 2px solid rgba(255, 255, 255, 0.2);
`

const MoodSelectorTitle = styled.h3`
	font-size: 1.5rem;
	margin-bottom: 1.5rem;
	text-align: center;
`

const MoodGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
	gap: 1rem;
`

const MoodButton = styled(motion.button)`
	padding: 1rem;
	border: none;
	border-radius: 15px;
	font-size: 2rem;
	cursor: pointer;
	background: ${props => props.isSelected ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.1)'};
	backdrop-filter: blur(10px);
	border: 2px solid ${props => props.isSelected ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.2)'};
	transition: all 0.3s ease;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.5rem;
	color: white;

	&:hover {
		background: rgba(255, 255, 255, 0.2);
		transform: translateY(-3px);
	}
`

const MoodLabel = styled.span`
	font-size: 0.9rem;
	font-weight: 500;
	text-transform: capitalize;
`

const FaceDetectionMoodAI = ({ onRecommendationsRequested }) => {
	const [currentEmotion, setCurrentEmotion] = useState(null)
	const [recommendations, setRecommendations] = useState([])
	const [selectedMood, setSelectedMood] = useState(null)
	const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false)
	const abortControllerRef = useRef(null)
	const [allMoods] = useState([
		{ key: 'happy', emoji: '😊', label: 'Happy' },
		{ key: 'sad', emoji: '😢', label: 'Sad' },
		{ key: 'angry', emoji: '😠', label: 'Angry' },
		{ key: 'surprised', emoji: '😲', label: 'Surprised' },
		{ key: 'fearful', emoji: '😨', label: 'Fearful' },
		{ key: 'disgusted', emoji: '🤢', label: 'Disgusted' },
		{ key: 'neutral', emoji: '😐', label: 'Neutral' },
		{ key: 'excited', emoji: '🤩', label: 'Excited' },
		{ key: 'calm', emoji: '😌', label: 'Calm' },
		{ key: 'anxious', emoji: '😰', label: 'Anxious' },
		{ key: 'romantic', emoji: '😍', label: 'Romantic' },
		{ key: 'energetic', emoji: '⚡', label: 'Energetic' },
	])

	// Legacy hardcoded recommendations (fallback)
	const emotionRecommendations = {
		happy: [
			{ id: 1, title: 'The Lion King', genre: 'Adventure', emoji: '🦁', description: 'A heartwarming tale of courage and family' },
			{ id: 2, title: 'Moana', genre: 'Adventure', emoji: '🌊', description: 'An inspiring journey of self-discovery' },
			{ id: 3, title: 'Frozen', genre: 'Musical', emoji: '❄️', description: 'A magical story of sisterly love' },
			{ id: 4, title: 'Toy Story', genre: 'Comedy', emoji: '🤖', description: 'Friendship and adventure with toys' },
			{ id: 5, title: 'Zootopia', genre: 'Comedy', emoji: '🦊', description: 'A fun-filled mystery adventure' },
			{ id: 6, title: 'Tangled', genre: 'Musical', emoji: '👑', description: 'A magical adventure with Rapunzel' },
			{ id: 7, title: 'The Princess and the Frog', genre: 'Musical', emoji: '🐸', description: 'Jazz-filled New Orleans adventure' },
		],
		sad: [
			{ id: 8, title: 'Inside Out', genre: 'Drama', emoji: '🧠', description: 'Understanding emotions and growing up' },
			{ id: 9, title: 'Coco', genre: 'Drama', emoji: '🎸', description: 'A beautiful story about family and music' },
			{ id: 10, title: 'Up', genre: 'Adventure', emoji: '🎈', description: 'An uplifting adventure about love and loss' },
			{ id: 11, title: 'Finding Nemo', genre: 'Adventure', emoji: '🐠', description: 'A touching father-son journey' },
			{ id: 12, title: 'The Good Dinosaur', genre: 'Adventure', emoji: '🦕', description: 'Courage and friendship in prehistoric times' },
			{ id: 13, title: 'Bambi', genre: 'Drama', emoji: '🦌', description: 'A timeless tale of growing up' },
			{ id: 14, title: 'The Fox and the Hound', genre: 'Drama', emoji: '🦊', description: 'An unlikely friendship story' },
		],
		angry: [
			{ id: 15, title: 'The Incredibles', genre: 'Action', emoji: '💪', description: 'Superhero action and family dynamics' },
			{ id: 16, title: 'Big Hero 6', genre: 'Action', emoji: '🤖', description: 'Robotics and heroism' },
			{ id: 17, title: 'Wreck-It Ralph', genre: 'Action', emoji: '🎮', description: 'Video game adventure and redemption' },
			{ id: 18, title: 'Brave', genre: 'Adventure', emoji: '🏹', description: 'A warrior princess\'s journey' },
			{ id: 19, title: 'Mulan', genre: 'Action', emoji: '⚔️', description: 'Courage and honor in ancient China' },
			{ id: 20, title: 'Hercules', genre: 'Action', emoji: '⚡', description: 'Mythological strength and heroism' },
			{ id: 21, title: 'The Hunchback of Notre Dame', genre: 'Drama', emoji: '🔔', description: 'Acceptance and inner beauty' },
		],
		surprised: [
			{ id: 22, title: 'Alice in Wonderland', genre: 'Fantasy', emoji: '🐰', description: 'A whimsical journey through wonderland' },
			{ id: 23, title: 'The Nightmare Before Christmas', genre: 'Fantasy', emoji: '🎃', description: 'A unique stop-motion adventure' },
			{ id: 24, title: 'Monsters Inc', genre: 'Comedy', emoji: '👹', description: 'Monsters and laughter' },
			{ id: 25, title: 'Coraline', genre: 'Fantasy', emoji: '🪡', description: 'A mysterious parallel world' },
			{ id: 26, title: 'The Little Mermaid', genre: 'Fantasy', emoji: '🧜', description: 'Underwater adventure and dreams' },
			{ id: 27, title: 'Aladdin', genre: 'Fantasy', emoji: '🧞', description: 'Magic carpets and wishes' },
			{ id: 28, title: 'Fantasia', genre: 'Fantasy', emoji: '🎵', description: 'Classical music and animation' },
		],
		fearful: [
			{ id: 29, title: 'Monsters University', genre: 'Comedy', emoji: '🎓', description: 'Overcoming fears with friendship' },
			{ id: 30, title: 'Lilo & Stitch', genre: 'Comedy', emoji: '👽', description: 'Family and acceptance' },
			{ id: 31, title: 'The Haunted Mansion', genre: 'Comedy', emoji: '👻', description: 'Spooky fun and adventure' },
			{ id: 32, title: 'Hocus Pocus', genre: 'Comedy', emoji: '🧹', description: 'Halloween magic and mischief' },
			{ id: 33, title: 'The Adventures of Ichabod', genre: 'Comedy', emoji: '🎃', description: 'A spooky but fun tale' },
			{ id: 34, title: 'The Black Cauldron', genre: 'Fantasy', emoji: '⚗️', description: 'Courage in the face of darkness' },
			{ id: 35, title: 'Soul', genre: 'Drama', emoji: '🎹', description: 'Finding purpose and meaning' },
		],
		disgusted: [
			{ id: 36, title: 'Ratatouille', genre: 'Comedy', emoji: '🐭', description: 'Cooking and following your dreams' },
			{ id: 37, title: 'The Princess and the Frog', genre: 'Comedy', emoji: '🐸', description: 'Hard work and determination' },
			{ id: 38, title: 'Emperor\'s New Groove', genre: 'Comedy', emoji: '🦙', description: 'Hilarious transformation story' },
			{ id: 39, title: 'Chicken Little', genre: 'Comedy', emoji: '🐔', description: 'Standing up for yourself' },
			{ id: 40, title: 'Home on the Range', genre: 'Comedy', emoji: '🐄', description: 'Farm animals save the day' },
			{ id: 41, title: 'The Aristocats', genre: 'Comedy', emoji: '🐱', description: 'Jazz and adventure in Paris' },
			{ id: 42, title: 'Oliver & Company', genre: 'Comedy', emoji: '🐕', description: 'Street-smart animals in NYC' },
		],
		neutral: [
			{ id: 43, title: 'Wall-E', genre: 'Sci-Fi', emoji: '🤖', description: 'Love and environmental awareness' },
			{ id: 44, title: 'A Bug\'s Life', genre: 'Adventure', emoji: '🐜', description: 'Teamwork and standing together' },
			{ id: 45, title: 'Finding Dory', genre: 'Adventure', emoji: '🐟', description: 'Memory and friendship' },
			{ id: 46, title: 'Bolt', genre: 'Adventure', emoji: '🐕', description: 'Discovering your true self' },
			{ id: 47, title: 'The Rescuers', genre: 'Adventure', emoji: '🐭', description: 'Helping others in need' },
			{ id: 48, title: 'Treasure Planet', genre: 'Sci-Fi', emoji: '🏴‍☠️', description: 'Space adventure and treasure' },
			{ id: 49, title: 'Atlantis: The Lost Empire', genre: 'Adventure', emoji: '🌊', description: 'Discovery and exploration' },
		],
		// Additional moods
		excited: [
			{ id: 50, title: 'The Avengers', genre: 'Action', emoji: '🦸', description: 'Superhero team-up action' },
			{ id: 51, title: 'Star Wars', genre: 'Sci-Fi', emoji: '⭐', description: 'Epic space adventure' },
			{ id: 52, title: 'Pirates of the Caribbean', genre: 'Adventure', emoji: '🏴‍☠️', description: 'Swashbuckling adventure' },
			{ id: 53, title: 'Iron Man', genre: 'Action', emoji: '🤖', description: 'Technology and heroism' },
			{ id: 54, title: 'Guardians of the Galaxy', genre: 'Action', emoji: '🚀', description: 'Space adventure with humor' },
		],
		calm: [
			{ id: 55, title: 'Bambi', genre: 'Nature', emoji: '🦌', description: 'Peaceful forest life' },
			{ id: 56, title: 'Fantasia', genre: 'Musical', emoji: '🎵', description: 'Classical music and visuals' },
			{ id: 57, title: 'The Many Adventures of Winnie the Pooh', genre: 'Comedy', emoji: '🐻', description: 'Gentle stories from the Hundred Acre Wood' },
			{ id: 58, title: 'Lady and the Tramp', genre: 'Romance', emoji: '🐕', description: 'A romantic tale' },
			{ id: 59, title: 'The Jungle Book', genre: 'Adventure', emoji: '🐺', description: 'Nature and friendship' },
		],
		anxious: [
			{ id: 60, title: 'Inside Out', genre: 'Drama', emoji: '🧠', description: 'Understanding and managing emotions' },
			{ id: 61, title: 'Soul', genre: 'Drama', emoji: '🎹', description: 'Finding peace and purpose' },
			{ id: 62, title: 'The Good Dinosaur', genre: 'Adventure', emoji: '🦕', description: 'Overcoming fears' },
			{ id: 63, title: 'Finding Nemo', genre: 'Adventure', emoji: '🐠', description: 'Facing challenges with courage' },
			{ id: 64, title: 'Monsters University', genre: 'Comedy', emoji: '🎓', description: 'Building confidence' },
		],
		romantic: [
			{ id: 65, title: 'Beauty and the Beast', genre: 'Romance', emoji: '🌹', description: 'True love and inner beauty' },
			{ id: 66, title: 'The Little Mermaid', genre: 'Romance', emoji: '🧜', description: 'Love conquers all' },
			{ id: 67, title: 'Tangled', genre: 'Romance', emoji: '👑', description: 'Adventure and romance' },
			{ id: 68, title: 'Enchanted', genre: 'Romance', emoji: '✨', description: 'Fairy tale romance' },
			{ id: 69, title: 'Lady and the Tramp', genre: 'Romance', emoji: '🐕', description: 'A classic love story' },
		],
		energetic: [
			{ id: 70, title: 'The Incredibles', genre: 'Action', emoji: '💪', description: 'High-energy superhero action' },
			{ id: 71, title: 'Big Hero 6', genre: 'Action', emoji: '🤖', description: 'Fast-paced robotics adventure' },
			{ id: 72, title: 'Wreck-It Ralph', genre: 'Action', emoji: '🎮', description: 'Video game excitement' },
			{ id: 73, title: 'Hercules', genre: 'Action', emoji: '⚡', description: 'Mythological action' },
			{ id: 74, title: 'Mulan', genre: 'Action', emoji: '⚔️', description: 'Intense battle sequences' },
		],
	}

	useEffect(() => {
		// Cleanup on unmount
		return () => {
			if (abortControllerRef.current) {
				abortControllerRef.current.abort()
			}
		}
	}, [])


	const getRecommendations = async (mood = null) => {
		const emotionToUse = mood || currentEmotion || selectedMood
		
		if (!emotionToUse) {
			alert('Please select a mood first!')
			return
		}

		const emotionKey = emotionToUse.toLowerCase()
		// Map detected emotions to our recommendation categories
		const emotionMapping = {
			happy: 'happy',
			sad: 'sad',
			angry: 'angry',
			surprised: 'surprised',
			fearful: 'fearful',
			disgusted: 'disgusted',
			neutral: 'neutral',
			excited: 'excited',
			calm: 'calm',
			anxious: 'anxious',
			romantic: 'romantic',
			energetic: 'energetic',
		}
		
		// Try to find exact match, or use neutral as fallback
		const mappedEmotion = emotionMapping[emotionKey] || emotionKey || 'neutral'
		setCurrentEmotion(mappedEmotion)
		setIsLoadingRecommendations(true)
		setRecommendations([])

		// Cancel any previous requests
		if (abortControllerRef.current) {
			abortControllerRef.current.abort()
		}
		abortControllerRef.current = new AbortController()

		try {
			// Fetch real recommendations from TMDB API
			const recs = await fetchMoodRecommendations({
				signal: abortControllerRef.current.signal,
				emotion: mappedEmotion,
			})

			if (recs && recs.length > 0) {
				setRecommendations(recs)
				if (onRecommendationsRequested) {
					onRecommendationsRequested(recs, mappedEmotion)
				}
			} else {
				// Fallback to hardcoded recommendations if API fails
				console.warn('API returned no results, using fallback recommendations')
				const fallbackRecs = emotionRecommendations[mappedEmotion] || emotionRecommendations.neutral
				setRecommendations(fallbackRecs || [])
			}
		} catch (error) {
			if (error.name !== 'AbortError') {
				console.error('Error fetching recommendations:', error)
				// Fallback to hardcoded recommendations
				const fallbackRecs = emotionRecommendations[mappedEmotion] || emotionRecommendations.neutral
				setRecommendations(fallbackRecs || [])
				setDetectionStatus('Using fallback recommendations. Check your connection.')
			}
		} finally {
			setIsLoadingRecommendations(false)
		}
	}

	const handleMoodSelect = async (moodKey) => {
		setSelectedMood(moodKey)
		setCurrentEmotion(moodKey)
		await getRecommendations(moodKey)
	}

	const getEmotionEmoji = (emotion) => {
		const emojiMap = {
			happy: '😊',
			sad: '😢',
			angry: '😠',
			surprised: '😲',
			fearful: '😨',
			disgusted: '🤢',
			neutral: '😐',
			excited: '🤩',
			calm: '😌',
			anxious: '😰',
			romantic: '😍',
			energetic: '⚡',
		}
		return emojiMap[emotion] || '😐'
	}

	const getEmotionColor = (emotion) => {
		const colorMap = {
			happy: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
			sad: 'linear-gradient(135deg, #4A90E2 0%, #357ABD 100%)',
			angry: 'linear-gradient(135deg, #FF4500 0%, #DC143C 100%)',
			surprised: 'linear-gradient(135deg, #FF69B4 0%, #FF1493 100%)',
			fearful: 'linear-gradient(135deg, #9370DB 0%, #8A2BE2 100%)',
			disgusted: 'linear-gradient(135deg, #9ACD32 0%, #6B8E23 100%)',
			neutral: 'linear-gradient(135deg, #708090 0%, #2F4F4F 100%)',
			excited: 'linear-gradient(135deg, #FFD700 0%, #FF6347 100%)',
			calm: 'linear-gradient(135deg, #87CEEB 0%, #4682B4 100%)',
			anxious: 'linear-gradient(135deg, #FFA07A 0%, #FF6347 100%)',
			romantic: 'linear-gradient(135deg, #FFB6C1 0%, #FF69B4 100%)',
			energetic: 'linear-gradient(135deg, #FF4500 0%, #FFD700 100%)',
		}
		return colorMap[emotion] || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
	}

	const getEmotionDescription = (emotion) => {
		const descMap = {
			happy: 'You look happy! Let\'s keep that positive energy going!',
			sad: 'Feeling down? These heartwarming stories might help lift your spirits.',
			angry: 'Need to channel that energy? These action-packed adventures are perfect!',
			surprised: 'Caught off guard? These surprising adventures will keep you on your toes!',
			fearful: 'Feeling anxious? These comforting stories can help ease your worries.',
			disgusted: 'Not feeling great? These fun comedies might turn that frown upside down!',
			neutral: 'Feeling neutral? Explore these diverse adventures!',
			excited: 'Full of energy! These thrilling adventures match your excitement!',
			calm: 'Feeling peaceful? These gentle stories are perfect for you.',
			anxious: 'Feeling worried? These calming stories can help you relax.',
			romantic: 'Feeling romantic? These love stories are perfect for you!',
			energetic: 'Full of energy! These action-packed films match your vibe!',
		}
		return descMap[emotion] || 'Let\'s find something great to watch!'
	}

	return (
		<FaceDetectionContainer>
			<h1 style={{ fontSize: '3rem', marginBottom: '1rem', textAlign: 'center' }}>
				🎭 Mood-Based Recommendations
			</h1>
			<p style={{ fontSize: '1.2rem', marginBottom: '2rem', textAlign: 'center', opacity: 0.9 }}>
				Choose your mood to get personalized movie and show recommendations
			</p>

			<MoodSelectorContainer>
				<MoodSelectorTitle>Select Your Mood</MoodSelectorTitle>
				<MoodGrid>
					{allMoods.map((mood) => (
						<MoodButton
							key={mood.key}
							isSelected={selectedMood === mood.key || currentEmotion === mood.key}
							onClick={() => handleMoodSelect(mood.key)}
							whileHover={{ scale: 1.1 }}
							whileTap={{ scale: 0.9 }}
						>
							<span>{mood.emoji}</span>
							<MoodLabel>{mood.label}</MoodLabel>
						</MoodButton>
					))}
				</MoodGrid>
			</MoodSelectorContainer>

			<AnimatePresence>
				{currentEmotion && (
					<EmotionDisplay
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -20 }}
						style={{
							background: getEmotionColor(currentEmotion),
						}}
					>
						<EmotionTitle>Selected Mood</EmotionTitle>
						<EmotionValue>
							{getEmotionEmoji(currentEmotion)} {currentEmotion.toUpperCase()}
						</EmotionValue>
						<p style={{ textAlign: 'center', fontSize: '1.1rem', marginTop: '1rem', opacity: 0.9 }}>
							{getEmotionDescription(currentEmotion)}
						</p>
					</EmotionDisplay>
				)}
			</AnimatePresence>

			{recommendations.length > 0 && (
				<RecommendationsContainer
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
				>
					<RecommendationsTitle>🎬 Recommended for You</RecommendationsTitle>
					{isLoadingRecommendations ? (
						<LoadingText>Loading recommendations...</LoadingText>
					) : recommendations.length > 0 ? (
						<RecommendationsGrid>
							{recommendations.map((rec) => {
								const isMovie = rec.type === 'movie' || rec.media_type === 'movie'
								const title = rec.title || rec.name
								const releaseDate = rec.release_date || rec.first_air_date
								const year = releaseDate ? new Date(releaseDate).getFullYear() : ''
								const genres = rec.genre_ids ? rec.genre_ids.join(', ') : ''
								
								return (
									<RecommendationCard
										key={`${rec.id}-${rec.type || rec.media_type}`}
										whileHover={{ scale: 1.05, y: -5 }}
										whileTap={{ scale: 0.95 }}
										onClick={() => {
											const path = isMovie 
												? `/disney-plus-clone/movie/${rec.id}`
												: `/disney-plus-clone/series/${rec.id}`
											window.location.href = path
										}}
									>
										<RecommendationImage 
											posterPath={rec.poster_path}
											bgColor="linear-gradient(135deg, rgba(102, 126, 234, 0.8) 0%, rgba(118, 75, 162, 0.8) 100%)"
										>
											{!rec.poster_path && <span>{rec.emoji || '🎬'}</span>}
										</RecommendationImage>
										<RecommendationTitle>{title}</RecommendationTitle>
										<p style={{ textAlign: 'center', fontSize: '0.85rem', opacity: 0.7, marginTop: '0.25rem' }}>
											{year && `${year} • `}{isMovie ? 'Movie' : 'Series'}
										</p>
										{rec.overview && (
											<RecommendationDescription>
												{rec.overview.length > 100 
													? `${rec.overview.substring(0, 100)}...` 
													: rec.overview}
											</RecommendationDescription>
										)}
									</RecommendationCard>
								)
							})}
						</RecommendationsGrid>
					) : (
						<LoadingText>No recommendations found. Try selecting a different mood.</LoadingText>
					)}
				</RecommendationsContainer>
			)}
		</FaceDetectionContainer>
	)
}

export default FaceDetectionMoodAI

