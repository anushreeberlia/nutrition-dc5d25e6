const express = require('express');
const cors = require('cors');
const axios = require('axios');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Athlete Nutrition API is running' });
});

// Generate daily plan
app.post('/api/daily-plan', (req, res) => {
  const { activityType, energyLevel, date } = req.body;
  
  // Calculate calories based on activity and energy level
  let baseCalories = 1800;
  const activityMultipliers = {
    'muay-thai': 1.3,
    'running': 1.25,
    'soccer': 1.3,
    'strength': 1.15,
    'rest': 1.0
  };
  
  const energyAdjustment = {
    'low': 0.95,
    'medium': 1.0,
    'high': 1.05
  };
  
  const targetCalories = Math.round(baseCalories * activityMultipliers[activityType] * energyAdjustment[energyLevel]);
  const proteinTarget = Math.round(targetCalories * 0.25 / 4); // 25% of calories from protein
  const hydrationTarget = activityType === 'rest' ? 2.5 : 3.5; // liters
  
  const plan = {
    date,
    activityType,
    energyLevel,
    targetCalories,
    proteinTarget,
    hydrationTarget,
    meals: generateMeals(targetCalories, proteinTarget),
    workout: generateWorkoutPlan(activityType),
    recovery: generateRecoveryPlan(activityType, energyLevel)
  };
  
  const savedPlan = db.insert('dailyPlans', plan);
  res.json(savedPlan);
});

// Get daily plan
app.get('/api/daily-plan/:date', (req, res) => {
  const { date } = req.params;
  const plans = db.getAll('dailyPlans');
  const plan = plans.find(p => p.date === date);
  
  if (!plan) {
    return res.status(404).json({ error: 'Plan not found' });
  }
  
  res.json(plan);
});

// Gut health tracking
app.post('/api/gut-health', (req, res) => {
  const { date, bloatingLevel, constipation, triggerFoods, notes } = req.body;
  
  const entry = {
    date,
    bloatingLevel,
    constipation,
    triggerFoods: triggerFoods || [],
    notes: notes || '',
    recommendations: generateGutHealthRecommendations(bloatingLevel, constipation)
  };
  
  const saved = db.insert('gutHealth', entry);
  res.json(saved);
});

// Get gut health data
app.get('/api/gut-health', (req, res) => {
  const entries = db.getAll('gutHealth');
  res.json(entries.sort((a, b) => new Date(b.date) - new Date(a.date)));
});

// Progress tracking
app.post('/api/progress', (req, res) => {
  const { date, weight, waistMeasurement, bloatingScore, energyLevel, performanceNotes } = req.body;
  
  const entry = {
    date,
    weight,
    waistMeasurement,
    bloatingScore,
    energyLevel,
    performanceNotes: performanceNotes || ''
  };
  
  const saved = db.insert('progress', entry);
  res.json(saved);
});

// Get progress data
app.get('/api/progress', (req, res) => {
  const entries = db.getAll('progress');
  res.json(entries.sort((a, b) => new Date(a.date) - new Date(b.date)));
});

// Food intelligence
app.post('/api/analyze-food', (req, res) => {
  const { foodName } = req.body;
  const analysis = analyzeFoodIntelligence(foodName);
  res.json(analysis);
});

// External lunch menu integration
app.get('/api/lunch-menu', async (req, res) => {
  try {
    // Placeholder for external API - in real app would fetch from Uber cafe menu
    const mockLunchOptions = [
      {
        name: 'Grilled Chicken Salad',
        protein: 35,
        calories: 320,
        bloatRisk: 'low',
        ingredients: ['chicken breast', 'mixed greens', 'tomatoes', 'cucumber']
      },
      {
        name: 'Salmon Bowl',
        protein: 28,
        calories: 410,
        bloatRisk: 'low',
        ingredients: ['salmon', 'quinoa', 'avocado', 'broccoli']
      },
      {
        name: 'Turkey Wrap',
        protein: 25,
        calories: 380,
        bloatRisk: 'medium',
        ingredients: ['turkey', 'whole wheat tortilla', 'lettuce', 'tomato']
      }
    ];
    
    res.json(mockLunchOptions);
  } catch (error) {
    console.error('Error fetching lunch menu:', error);
    res.status(500).json({ error: 'Failed to fetch lunch menu' });
  }
});

function generateMeals(targetCalories, proteinTarget) {
  const breakfastCalories = Math.round(targetCalories * 0.25);
  const lunchCalories = Math.round(targetCalories * 0.35);
  const dinnerCalories = Math.round(targetCalories * 0.30);
  const snackCalories = Math.round(targetCalories * 0.10);
  
  return {
    breakfast: {
      name: 'Protein Power Bowl',
      calories: breakfastCalories,
      protein: Math.round(proteinTarget * 0.25),
      ingredients: ['Greek yogurt', 'berries', 'protein powder', 'almonds'],
      bloatRisk: 'low'
    },
    lunch: {
      name: 'Athlete Fuel Salad',
      calories: lunchCalories,
      protein: Math.round(proteinTarget * 0.35),
      ingredients: ['grilled chicken', 'quinoa', 'spinach', 'avocado'],
      bloatRisk: 'low'
    },
    dinner: {
      name: 'Recovery Plate',
      calories: dinnerCalories,
      protein: Math.round(proteinTarget * 0.30),
      ingredients: ['salmon', 'sweet potato', 'asparagus', 'olive oil'],
      bloatRisk: 'low'
    },
    snack: {
      name: 'Pre/Post Workout',
      calories: snackCalories,
      protein: Math.round(proteinTarget * 0.10),
      ingredients: ['protein shake', 'banana'],
      bloatRisk: 'low'
    }
  };
}

function generateWorkoutPlan(activityType) {
  if (activityType === 'rest') {
    return {
      type: 'recovery',
      duration: '20-30 minutes',
      activities: ['gentle yoga', 'walking', 'stretching', 'foam rolling']
    };
  }
  
  if (['muay-thai', 'running', 'soccer'].includes(activityType)) {
    return {
      type: 'strength',
      duration: '10 minutes',
      exercises: [
        { name: 'Sumo Squats', reps: '12-15', sets: 2 },
        { name: 'Side Lunges', reps: '10 each side', sets: 2 },
        { name: 'Romanian Deadlifts', reps: '12', sets: 2 },
        { name: 'Bent-over Rows', reps: '10-12', sets: 2 },
        { name: 'Reverse Crunches', reps: '15', sets: 2 }
      ]
    };
  }
  
  return null;
}

function generateRecoveryPlan(activityType, energyLevel) {
  const baseRecommendations = ['8+ hours sleep', '2-3L water'];
  
  if (energyLevel === 'low') {
    baseRecommendations.push('Extra protein', 'Early bedtime', 'Light stretching');
  }
  
  if (activityType === 'muay-thai') {
    baseRecommendations.push('Ice bath/cold shower', 'Protein within 30min');
  }
  
  return {
    priority: energyLevel === 'low' ? 'high' : 'medium',
    recommendations: baseRecommendations
  };
}

function generateGutHealthRecommendations(bloatingLevel, constipation) {
  const recommendations = [];
  
  if (bloatingLevel >= 7) {
    recommendations.push('Avoid dairy and high-FODMAP foods today');
    recommendations.push('Drink peppermint tea');
    recommendations.push('Take a 10-minute walk after meals');
  }
  
  if (constipation) {
    recommendations.push('Increase fiber intake gradually');
    recommendations.push('Drink extra water (3-4L today)');
    recommendations.push('Include prunes or kiwi fruit');
  }
  
  if (bloatingLevel <= 3 && !constipation) {
    recommendations.push('Great gut health today! Continue current eating pattern');
  }
  
  return recommendations;
}

function analyzeFoodIntelligence(foodName) {
  const foodLower = foodName.toLowerCase();
  
  // Simple food intelligence database
  const foodData = {
    'chicken breast': { fatLoss: 'high', bloatRisk: 'low', protein: 'high', athletic: 'high' },
    'salmon': { fatLoss: 'high', bloatRisk: 'low', protein: 'high', athletic: 'high' },
    'greek yogurt': { fatLoss: 'medium', bloatRisk: 'medium', protein: 'high', athletic: 'medium' },
    'broccoli': { fatLoss: 'high', bloatRisk: 'medium', protein: 'low', athletic: 'medium' },
    'quinoa': { fatLoss: 'medium', bloatRisk: 'low', protein: 'medium', athletic: 'high' },
    'beans': { fatLoss: 'medium', bloatRisk: 'high', protein: 'medium', athletic: 'medium' },
    'dairy': { fatLoss: 'low', bloatRisk: 'high', protein: 'medium', athletic: 'low' }
  };
  
  // Default analysis if food not found
  let analysis = foodData[foodLower] || {
    fatLoss: 'medium',
    bloatRisk: 'medium',
    protein: 'medium',
    athletic: 'medium'
  };
  
  // Add flags
  const flags = [];
  if (foodLower.includes('cheese') || foodLower.includes('milk') || foodLower.includes('dairy')) {
    flags.push('dairy sensitivity risk');
  }
  if (foodLower.includes('processed') || foodLower.includes('packaged')) {
    flags.push('ultra-processed');
  }
  if (foodLower.includes('salt') || foodLower.includes('sodium')) {
    flags.push('high sodium');
  }
  
  return { ...analysis, flags, foodName };
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});