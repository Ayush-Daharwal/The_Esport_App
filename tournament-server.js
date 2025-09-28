require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Tournament Schema
const tournamentSchema = new mongoose.Schema({
  roomId: { type: String, unique: true },
  game: String,
  tournamentName: String,
  maxParticipants: Number,
  entryFee: Number,
  prizePool: Number,
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['pending', 'active', 'completed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  startTime: Date,
  endTime: Date,
  paymentStatus: { type: String, enum: ['pending', 'completed'], default: 'pending' }
});

const Tournament = mongoose.model('Tournament', tournamentSchema);

// Payment Schema
const paymentSchema = new mongoose.Schema({
  tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  amount: Number,
  currency: String,
  paymentMethod: String,
  transactionId: String,
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const Payment = mongoose.model('Payment', paymentSchema);

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to GameHive Tournament Server' });
});

// Tournament routes will be added here
// app.use('/api/tournaments', require('./routes/tournament.routes'));

// Create Tournament
app.post('/api/tournaments', async (req, res) => {
  try {
    const {
      game,
      tournamentName,
      maxParticipants,
      entryFee,
      prizePool,
      paymentMethod
    } = req.body;

    // Generate unique room ID
    const roomId = uuidv4().substring(0, 8).toUpperCase();

    // Create tournament
    const tournament = new Tournament({
      roomId,
      game,
      tournamentName,
      maxParticipants,
      entryFee,
      prizePool,
      // host: req.user._id // Will be added when authentication is implemented
    });

    await tournament.save();

    // Create payment record
    const payment = new Payment({
      tournamentId: tournament._id,
      // userId: req.user._id, // Will be added when authentication is implemented
      amount: 10, // Hosting fee
      currency: 'USD',
      paymentMethod
    });

    await payment.save();

    res.json({
      success: true,
      roomId,
      tournamentId: tournament._id
    });
  } catch (error) {
    console.error('Error creating tournament:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create tournament'
    });
  }
});

// Get Tournament Details
app.get('/api/tournaments/:roomId', async (req, res) => {
  try {
    const tournament = await Tournament.findOne({ roomId: req.params.roomId });
    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found'
      });
    }

    res.json({
      success: true,
      tournament
    });
  } catch (error) {
    console.error('Error fetching tournament:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tournament details'
    });
  }
});

// Join Tournament
app.post('/api/tournaments/:roomId/join', async (req, res) => {
  try {
    const tournament = await Tournament.findOne({ roomId: req.params.roomId });
    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found'
      });
    }

    // Check if tournament is full
    if (tournament.participants.length >= tournament.maxParticipants) {
      return res.status(400).json({
        success: false,
        error: 'Tournament is full'
      });
    }

    // Create payment record for entry fee
    const payment = new Payment({
      tournamentId: tournament._id,
      // userId: req.user._id, // Will be added when authentication is implemented
      amount: tournament.entryFee,
      currency: 'USD',
      paymentMethod: req.body.paymentMethod
    });

    await payment.save();

    // Add participant to tournament
    // tournament.participants.push(req.user._id); // Will be added when authentication is implemented
    await tournament.save();

    res.json({
      success: true,
      message: 'Successfully joined tournament'
    });
  } catch (error) {
    console.error('Error joining tournament:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to join tournament'
    });
  }
});

// Verify Payment
app.post('/api/payments/verify', async (req, res) => {
  try {
    const { paymentId, transactionId } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        error: 'Payment not found'
      });
    }

    // Update payment status
    payment.transactionId = transactionId;
    payment.status = 'completed';
    await payment.save();

    // If this is a tournament hosting payment, update tournament status
    if (payment.amount === 10) { // Hosting fee
      const tournament = await Tournament.findById(payment.tournamentId);
      tournament.paymentStatus = 'completed';
      await tournament.save();
    }

    res.json({
      success: true,
      message: 'Payment verified successfully'
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify payment'
    });
  }
});

// Generate Tournament Poster
app.get('/api/tournaments/:roomId/poster', async (req, res) => {
  try {
    const tournament = await Tournament.findOne({ roomId: req.params.roomId });
    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found'
      });
    }

    // Generate poster data
    const posterData = {
      tournamentName: tournament.tournamentName,
      game: tournament.game,
      maxParticipants: tournament.maxParticipants,
      entryFee: tournament.entryFee,
      prizePool: tournament.prizePool,
      roomId: tournament.roomId,
      // Add more details as needed
    };

    res.json({
      success: true,
      posterData
    });
  } catch (error) {
    console.error('Error generating poster:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate tournament poster'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Tournament server is running on port ${PORT}`);
}); 