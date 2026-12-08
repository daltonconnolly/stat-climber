// Starter plans offered during first-run setup. Free presets have one routine;
// Pro presets rotate several routines across the user's workout days.
(() => {
  const s = (name, detail = '3 x 10') => ({ name, detail, type: 'strength' });
  const c = (name, detail) => ({ name, detail, type: 'cardio' });

  window.PRESETS = [
    {
      id: 'gym-starter', name: 'Gym Starter', pro: false, where: ['gym'], goals: ['habit', 'weight', 'strength', 'cardio'],
      blurb: 'Five machines plus treadmill. The same easy routine every gym day.',
      routines: [{ name: 'Gym Starter', exercises: [
        c('Treadmill', '30 min'), s('Leg press'), s('Leg extension'), s('Chest press machine'), s('Tricep pushdown (cable)'),
      ] }],
    },
    {
      id: 'full-body-3', name: 'Full Body', pro: false, where: ['gym'], goals: ['strength', 'weight', 'habit'],
      blurb: 'Whole body on machines, with a short bike finisher. Great at 3 days a week.',
      routines: [{ name: 'Full Body', exercises: [
        s('Leg press'), s('Chest press machine'), s('Lat pulldown'), s('Seated cable row'), s('Shoulder press machine'), c('Bike', '15 min'),
      ] }],
    },
    {
      id: 'home-bodyweight', name: 'Home Bodyweight', pro: false, where: ['home', 'none'], goals: ['habit', 'weight', 'strength', 'cardio'],
      blurb: 'No equipment needed. Squats, push-ups, lunges, plank and a brisk walk.',
      routines: [{ name: 'Home Bodyweight', exercises: [
        s('Squats', '3 x 15'), s('Push-ups', '3 x 8'), s('Lunges', '3 x 10 each leg'), s('Plank', '3 x 30 sec'), c('Brisk walk', '20 min'),
      ] }],
    },
    {
      id: 'upper-lower', name: 'Upper / Lower', pro: true, where: ['gym'], goals: ['strength'],
      blurb: 'Alternate upper-body and lower-body days. Best at 4 days a week.',
      routines: [
        { name: 'Upper', exercises: [s('Chest press machine'), s('Lat pulldown'), s('Seated cable row'), s('Shoulder press machine'), s('Bicep curl'), s('Tricep pushdown (cable)')] },
        { name: 'Lower', exercises: [s('Leg press'), s('Leg curl'), s('Leg extension'), s('Hip thrust'), s('Calf raise', '3 x 15'), c('Treadmill', '15 min')] },
      ],
    },
    {
      id: 'ppl', name: 'Push / Pull / Legs', pro: true, where: ['gym'], goals: ['strength'],
      blurb: 'The classic three-day split. Run it 3 or 6 days a week.',
      routines: [
        { name: 'Push', exercises: [s('Chest press machine'), s('Shoulder press machine'), s('Incline press'), s('Lateral raise', '3 x 12'), s('Tricep pushdown (cable)')] },
        { name: 'Pull', exercises: [s('Lat pulldown'), s('Seated cable row'), s('Face pull', '3 x 15'), s('Bicep curl'), s('Back extension', '3 x 12')] },
        { name: 'Legs', exercises: [s('Leg press'), s('Leg curl'), s('Leg extension'), s('Hip thrust'), s('Calf raise', '3 x 15')] },
      ],
    },
    {
      id: 'cardio-builder', name: 'Cardio Builder', pro: true, where: ['gym'], goals: ['cardio', 'weight'],
      blurb: 'Treadmill and bike days with a core finisher, for stamina first.',
      routines: [
        { name: 'Treadmill + Core', exercises: [c('Treadmill', '30 min'), s('Plank', '3 x 30 sec'), s('Dead bug', '3 x 10')] },
        { name: 'Bike + Core', exercises: [c('Bike', '30 min'), s('Bicycle crunch', '3 x 15'), s('Side plank', '2 x 20 sec each')] },
      ],
    },
    {
      id: 'fat-loss-mix', name: 'Fat Loss Mix', pro: true, where: ['gym'], goals: ['weight'],
      blurb: 'Two strength days and two cardio-and-core days each week.',
      routines: [
        { name: 'Strength', exercises: [s('Leg press'), s('Chest press machine'), s('Lat pulldown'), s('Shoulder press machine'), s('Leg curl')] },
        { name: 'Cardio + Core', exercises: [c('Treadmill intervals', '25 min'), c('Rowing machine', '10 min'), s('Plank', '3 x 30 sec'), s('Bicycle crunch', '3 x 15')] },
      ],
    },
    {
      id: 'glutes-legs', name: 'Glutes & Legs Focus', pro: true, where: ['gym'], goals: ['strength', 'weight'],
      blurb: 'Two lower-body days, one upper day and one cardio day.',
      routines: [
        { name: 'Glutes', exercises: [s('Hip thrust'), s('Romanian deadlift'), s('Leg press'), s('Hip abductor machine', '3 x 15'), s('Cable kickback', '3 x 12 each')] },
        { name: 'Upper', exercises: [s('Chest press machine'), s('Seated cable row'), s('Shoulder press machine'), s('Lat pulldown')] },
        { name: 'Legs', exercises: [s('Smith machine squat'), s('Leg curl'), s('Leg extension'), s('Walking lunges', '3 x 10 each'), s('Calf raise', '3 x 15')] },
        { name: 'Cardio', exercises: [c('Stair climber', '20 min'), c('Treadmill incline walk', '15 min')] },
      ],
    },
    {
      id: 'dumbbell-home', name: 'Dumbbells at Home', pro: true, where: ['home'], goals: ['strength', 'weight', 'habit'],
      blurb: 'Two full-body dumbbell routines you alternate.',
      routines: [
        { name: 'Dumbbell A', exercises: [s('Goblet squat'), s('Dumbbell floor press'), s('Dumbbell row'), s('Dumbbell shoulder press'), s('Dumbbell RDL')] },
        { name: 'Dumbbell B', exercises: [s('Reverse lunge', '3 x 10 each'), s('Push-ups', '3 x 8'), s('Dumbbell curl'), s('Overhead tricep extension'), s('Plank', '3 x 30 sec')] },
      ],
    },
  ];
})();
