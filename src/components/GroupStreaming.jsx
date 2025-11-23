import { useState, useEffect, useRef } from 'react'
import { ref, set, onValue, off, push, serverTimestamp } from 'firebase/database'
import { database, auth } from '@/firebase.js'
import ReactPlayer from 'react-player'
import styled from 'styled-components'
import { motion, AnimatePresence } from 'framer-motion'

const GroupStreamingContainer = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 2rem;
	background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
	min-height: 100vh;
	color: white;
`

const Header = styled.div`
	width: 100%;
	max-width: 1200px;
	margin-bottom: 2rem;
	text-align: center;
`

const Title = styled.h1`
	font-size: 3rem;
	margin-bottom: 1rem;
`

const RoomControls = styled.div`
	display: flex;
	gap: 1rem;
	margin-bottom: 2rem;
	flex-wrap: wrap;
	justify-content: center;
	align-items: center;
`

const Input = styled.input`
	padding: 12px 20px;
	border: none;
	border-radius: 12px;
	font-size: 16px;
	background: rgba(255, 255, 255, 0.2);
	color: white;
	backdrop-filter: blur(10px);
	border: 2px solid rgba(255, 255, 255, 0.3);
	outline: none;
	width: 200px;

	&::placeholder {
		color: rgba(255, 255, 255, 0.7);
	}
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

	&:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
`

const VideoContainer = styled.div`
	width: 100%;
	max-width: 1200px;
	background: rgba(0, 0, 0, 0.3);
	border-radius: 20px;
	padding: 2rem;
	margin-bottom: 2rem;
	backdrop-filter: blur(10px);
	border: 2px solid rgba(255, 255, 255, 0.2);
`

const VideoWrapper = styled.div`
	position: relative;
	width: 100%;
	padding-top: 56.25%;
	margin-bottom: 1rem;
	border-radius: 15px;
	overflow: hidden;
	background: #000;
`

const StyledReactPlayer = styled(ReactPlayer)`
	position: absolute;
	top: 0;
	left: 0;
`

const VideoUrlInput = styled(Input)`
	width: 100%;
	margin-bottom: 1rem;
`

const ParticipantsContainer = styled.div`
	display: flex;
	flex-direction: column;
	gap: 1rem;
	margin-bottom: 2rem;
	width: 100%;
	max-width: 1200px;
`

const ParticipantsTitle = styled.h2`
	font-size: 1.5rem;
	margin-bottom: 1rem;
`

const ParticipantsList = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 1rem;
`

const ParticipantCard = styled(motion.div)`
	background: rgba(255, 255, 255, 0.1);
	backdrop-filter: blur(10px);
	border-radius: 12px;
	padding: 1rem;
	border: 2px solid rgba(255, 255, 255, 0.2);
	display: flex;
	align-items: center;
	gap: 0.5rem;
`

const Avatar = styled.div`
	width: 40px;
	height: 40px;
	border-radius: 50%;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	display: flex;
	align-items: center;
	justify-content: center;
	font-weight: bold;
	font-size: 1.2rem;
`

const ChatContainer = styled.div`
	width: 100%;
	max-width: 1200px;
	background: rgba(255, 255, 255, 0.1);
	backdrop-filter: blur(10px);
	border-radius: 20px;
	padding: 1.5rem;
	border: 2px solid rgba(255, 255, 255, 0.2);
	display: flex;
	flex-direction: column;
	max-height: 400px;
`

const ChatTitle = styled.h2`
	font-size: 1.5rem;
	margin-bottom: 1rem;
`

const MessagesList = styled.div`
	flex: 1;
	overflow-y: auto;
	margin-bottom: 1rem;
	display: flex;
	flex-direction: column;
	gap: 0.5rem;
	padding-right: 0.5rem;

	&::-webkit-scrollbar {
		width: 8px;
	}

	&::-webkit-scrollbar-track {
		background: rgba(255, 255, 255, 0.1);
		border-radius: 10px;
	}

	&::-webkit-scrollbar-thumb {
		background: rgba(255, 255, 255, 0.3);
		border-radius: 10px;
	}
`

const Message = styled(motion.div)`
	background: rgba(255, 255, 255, 0.15);
	padding: 0.75rem;
	border-radius: 10px;
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
`

const MessageSender = styled.span`
	font-weight: bold;
	font-size: 0.9rem;
	opacity: 0.8;
`

const MessageText = styled.span`
	font-size: 1rem;
`

const ChatInputContainer = styled.div`
	display: flex;
	gap: 0.5rem;
`

const ChatInput = styled(Input)`
	flex: 1;
	margin: 0;
`

const StatusBadge = styled.div`
	display: inline-block;
	padding: 0.5rem 1rem;
	border-radius: 20px;
	background: ${props => props.status === 'connected' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255, 152, 0, 0.3)'};
	border: 2px solid ${props => props.status === 'connected' ? 'rgba(76, 175, 80, 0.5)' : 'rgba(255, 152, 0, 0.5)'};
	font-size: 0.9rem;
	margin-left: 1rem;
`

const GroupStreaming = () => {
	const [roomId, setRoomId] = useState('')
	const [currentRoom, setCurrentRoom] = useState(null)
	const [videoUrl, setVideoUrl] = useState('')
	const [playing, setPlaying] = useState(false)
	const [played, setPlayed] = useState(0)
	const [participants, setParticipants] = useState([])
	const [messages, setMessages] = useState([])
	const [newMessage, setNewMessage] = useState('')
	const [isHost, setIsHost] = useState(false)
	const playerRef = useRef(null)
	const user = auth.currentUser

	useEffect(() => {
		if (currentRoom) {
			const roomRef = ref(database, `rooms/${currentRoom}`)
			
			// Listen to room state changes
			onValue(roomRef, (snapshot) => {
				const data = snapshot.val()
				if (data) {
					if (data.videoUrl) setVideoUrl(data.videoUrl)
					if (data.playing !== undefined) setPlaying(data.playing)
					if (data.played !== undefined) setPlayed(data.played)
					if (data.participants) {
						setParticipants(Object.values(data.participants))
					}
				}
			})

			// Listen to messages
			const messagesRef = ref(database, `rooms/${currentRoom}/messages`)
			onValue(messagesRef, (snapshot) => {
				const data = snapshot.val()
				if (data) {
					setMessages(Object.values(data))
				}
			})

			return () => {
				off(roomRef)
				off(messagesRef)
			}
		}
	}, [currentRoom])

	const createRoom = async () => {
		if (!user) {
			alert('Please sign in to create a room')
			return
		}

		const newRoomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
		const roomRef = ref(database, `rooms/${newRoomId}`)
		
		await set(roomRef, {
			host: user.uid,
			videoUrl: '',
			playing: false,
			played: 0,
			participants: {
				[user.uid]: {
					uid: user.uid,
					displayName: user.displayName || user.email || 'Anonymous',
					joinedAt: serverTimestamp(),
				}
			},
			createdAt: serverTimestamp(),
		})

		setCurrentRoom(newRoomId)
		setRoomId(newRoomId)
		setIsHost(true)
	}

	const joinRoom = async () => {
		if (!roomId.trim()) {
			alert('Please enter a room ID')
			return
		}

		if (!user) {
			alert('Please sign in to join a room')
			return
		}

		const roomRef = ref(database, `rooms/${roomId}`)
		
		onValue(roomRef, (snapshot) => {
			if (!snapshot.exists()) {
				alert('Room not found')
				return
			}

			const data = snapshot.val()
			setCurrentRoom(roomId)
			setIsHost(data.host === user.uid)
			
			if (data.videoUrl) setVideoUrl(data.videoUrl)
			if (data.playing !== undefined) setPlaying(data.playing)
			if (data.played !== undefined) setPlayed(data.played)

			// Add participant
			const participantsRef = ref(database, `rooms/${roomId}/participants/${user.uid}`)
			set(participantsRef, {
				uid: user.uid,
				displayName: user.displayName || user.email || 'Anonymous',
				joinedAt: serverTimestamp(),
			})

			off(roomRef)
		}, { onlyOnce: true })
	}

	const leaveRoom = () => {
		if (currentRoom && user) {
			const participantRef = ref(database, `rooms/${currentRoom}/participants/${user.uid}`)
			set(participantRef, null)
		}
		setCurrentRoom(null)
		setRoomId('')
		setVideoUrl('')
		setPlaying(false)
		setPlayed(0)
		setParticipants([])
		setMessages([])
		setIsHost(false)
	}

	const updateVideoUrl = async (url) => {
		if (!currentRoom || !isHost) return
		
		try {
			await set(ref(database, `rooms/${currentRoom}/videoUrl`), url)
		} catch (error) {
			console.error('Error updating video URL:', error)
			alert('Failed to update video URL. Please try again.')
		}
	}

	const handlePlayPause = async () => {
		if (!currentRoom || !isHost) return
		
		const newPlaying = !playing
		setPlaying(newPlaying)
		try {
			await set(ref(database, `rooms/${currentRoom}/playing`), newPlaying)
		} catch (error) {
			console.error('Error updating play state:', error)
		}
	}

	const handleProgress = async (state) => {
		if (!currentRoom || !isHost) return
		
		// Only update every second to avoid too many writes
		if (Math.abs(state.playedSeconds - played) > 1) {
			setPlayed(state.playedSeconds)
			try {
				await set(ref(database, `rooms/${currentRoom}/played`), state.playedSeconds)
			} catch (error) {
				console.error('Error updating progress:', error)
			}
		}
	}

	const sendMessage = async () => {
		if (!newMessage.trim() || !currentRoom || !user) return

		try {
			const messagesRef = ref(database, `rooms/${currentRoom}/messages`)
			const newMessageRef = push(messagesRef)
			
			await set(newMessageRef, {
				uid: user.uid,
				displayName: user.displayName || user.email || 'Anonymous',
				text: newMessage,
				timestamp: serverTimestamp(),
			})

			setNewMessage('')
		} catch (error) {
			console.error('Error sending message:', error)
			alert('Failed to send message. Please try again.')
		}
	}

	const syncPlayer = () => {
		if (playerRef.current && !isHost && played > 0) {
			playerRef.current.seekTo(played)
		}
	}

	useEffect(() => {
		if (!isHost && played > 0) {
			syncPlayer()
		}
	}, [played, isHost])

	return (
		<GroupStreamingContainer>
			<Header>
				<Title>🎬 Group Watch Party</Title>
				{currentRoom && (
					<StatusBadge status="connected">
						Connected to Room: {currentRoom}
					</StatusBadge>
				)}
			</Header>

			{!currentRoom ? (
				<RoomControls>
					<Input
						type="text"
						placeholder="Enter Room ID"
						value={roomId}
						onChange={(e) => setRoomId(e.target.value)}
					/>
					<Button
						variant="primary"
						onClick={joinRoom}
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						🚪 Join Room
					</Button>
					<Button
						variant="primary"
						onClick={createRoom}
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						➕ Create Room
					</Button>
				</RoomControls>
			) : (
				<>
					<RoomControls>
						<Button
							variant="secondary"
							onClick={leaveRoom}
							whileHover={{ scale: 1.05 }}
							whileTap={{ scale: 0.95 }}
						>
							🚪 Leave Room
						</Button>
						{isHost && (
							<StatusBadge status="connected">You are the Host</StatusBadge>
						)}
					</RoomControls>

					<VideoContainer>
						{isHost && (
							<VideoUrlInput
								type="text"
								placeholder="Enter video URL (YouTube, Vimeo, etc.)"
								value={videoUrl}
								onChange={(e) => {
									setVideoUrl(e.target.value)
									updateVideoUrl(e.target.value)
								}}
							/>
						)}
						{videoUrl && (
							<VideoWrapper>
								<StyledReactPlayer
									ref={playerRef}
									url={videoUrl}
									playing={playing}
									controls
									width="100%"
									height="100%"
									onPlay={() => isHost && handlePlayPause()}
									onPause={() => isHost && handlePlayPause()}
									onProgress={handleProgress}
								/>
							</VideoWrapper>
						)}
					</VideoContainer>

					<ParticipantsContainer>
						<ParticipantsTitle>👥 Participants ({participants.length})</ParticipantsTitle>
						<ParticipantsList>
							{participants.map((participant) => (
								<ParticipantCard
									key={participant.uid}
									initial={{ opacity: 0, scale: 0.8 }}
									animate={{ opacity: 1, scale: 1 }}
									whileHover={{ scale: 1.05 }}
								>
									<Avatar>
										{participant.displayName?.charAt(0).toUpperCase() || 'A'}
									</Avatar>
									<span>{participant.displayName}</span>
									{participant.uid === user?.uid && (
										<span style={{ opacity: 0.7 }}>(You)</span>
									)}
								</ParticipantCard>
							))}
						</ParticipantsList>
					</ParticipantsContainer>

					<ChatContainer>
						<ChatTitle>💬 Chat</ChatTitle>
						<MessagesList>
							<AnimatePresence>
								{messages.map((message, index) => (
									<Message
										key={index}
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										exit={{ opacity: 0, x: 20 }}
									>
										<MessageSender>
											{message.displayName}
											{message.uid === user?.uid && ' (You)'}
										</MessageSender>
										<MessageText>{message.text}</MessageText>
									</Message>
								))}
							</AnimatePresence>
						</MessagesList>
						<ChatInputContainer>
							<ChatInput
								type="text"
								placeholder="Type a message..."
								value={newMessage}
								onChange={(e) => setNewMessage(e.target.value)}
								onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
							/>
							<Button
								variant="primary"
								onClick={sendMessage}
								whileHover={{ scale: 1.05 }}
								whileTap={{ scale: 0.95 }}
							>
								Send
							</Button>
						</ChatInputContainer>
					</ChatContainer>
				</>
			)}
		</GroupStreamingContainer>
	)
}

export default GroupStreaming

