export type BirdKey = 'eagle' | 'peacock' | 'dove' | 'owl';

export interface PersonalityFullProfile {
  key: BirdKey;
  birdName: string;
  discName: string;
  subtitle: string;
  letters: string[];
  typicalBehaviour: string[];
  extremeBehaviour: string[];
  whatDesire: string;
  whatTurnsOff: string;
  love: string;
  hate: string;
  motivatedBy: string;
  preferTo: string;
  watchOutFor: string[];
  successTips: string[];
  swot: {
    S: string[];
    W: string[];
    O: string[];
    T: string[];
  };
  relationships: {
    eagle: { summary: string; tip: string };
    peacock: { summary: string; tip: string };
    owl: { summary: string; tip: string };
    dove: { summary: string; tip: string };
  };
  workplaceTip: string;
}

export const APW_COVER_FOOTER = {
  company: 'Arch Point Wellness Pvt Ltd',
  email: 'Email - contactarchpoint@gmail.com',
  address:
    'Plot No 92, 64, Patel Marg, Mansarovar Sector 9,Mansarovar, Jaipur, Rajasthan 302020',
  contactLine: '9982507555, www.archpointwellness.com',
};

export const PAGE_QUOTES: Record<number, string> = {
  1: '“In every child there is a hidden genius. It’s our duty to bring it out.”',
  2: '“Everybody is a genius. But if you judge a fish by its ability to climb a tree, it will live its whole life believing that it is stupid.” — Albert Einstein',
  3: '“Education is not the learning of facts, but the training of the mind to think.” — Albert Einstein',
  4: '“Knowing yourself is the beginning of all wisdom.” — Aristotle',
  5: '“Personality can open doors, but only character and self-awareness can keep them open.”',
  6: '“Strength does not come from winning. Your struggles develop your strengths.”',
  7: '“Success is the sum of small efforts, repeated day in and day out.”',
  8: '“Turn your weaknesses into strengths and your opportunities into reality.”',
  9: '“The quality of your life is the quality of your relationships.”',
  10: '“Great teams are built when different strengths complement one another.”',
  11: '“Choose a job you love, and you will never have to work a day in your life.”',
  12: '“Find out what you like doing best, and get someone to pay you for doing it.”',
  13: '“Your work is going to fill a large part of your life — do what you believe is great work.”',
  14: '“The human brain is the most complex organ in the universe; balancing both hemispheres unlocks wholeness.”',
  15: '“Each lobe of the brain holds a specialized symphony waiting to be orchestrated.”',
  16: '“Self-knowledge is the foundation of purposeful growth and mastery.”',
  17: '“Potential is not an endpoint; it is the raw energy awaiting focused direction.”',
  18: '“Perception shapes how swiftly we gather, process, and respond to the world.”',
  19: '“Patience, encouragement, and right methods unlock every learner’s true pace.”',
  20: '“Every mind has its own doorway for receiving wisdom and experience.”',
  21: '“Respect how a learner thinks, and learning becomes effortless.”',
  22: '“Tell me and I forget, teach me and I may remember, involve me and I learn.”',
  23: '“When teaching matches learning style, curiosity turns into confidence.”',
  24: '“True capability is measured not by a single score, but by the harmony of IQ, EQ, AQ and CQ.”',
  25: '“It is not how smart you are that matters — what really counts is how you are smart.” — Howard Gardner',
  26: '“Words have the power to inspire, clarify, persuade, and transform lives.”',
  27: '“Logic takes you from A to B; reasoned inquiry opens the entire universe.”',
  28: '“Imagination is more important than knowledge; visualization turns thought into creation.”',
  29: '“Where words fail, music speaks.” — Hans Christian Andersen',
  30: '“He who knows others is wise; he who knows himself is enlightened.”',
  31: '“Alone we can do so little; together we can do so much.” — Helen Keller',
  32: '“Physical action and disciplined movement turn intention into reality.”',
  33: '“Look deep into nature, and then you will understand everything better.” — Albert Einstein',
  34: '“Intelligences work best not in isolation, but in dynamic harmony.”',
  35: '“Curiosity outside the classroom shapes character as deeply as study inside it.”',
  36: '“Choose a stream that matches your innate wiring, not merely external expectations.”',
  37: '“The happiest professionals build careers aligned with their strongest intelligences.”',
  38: '“Do what you are naturally wired to excel in, and excellence follows.”',
  39: '“Every domain rewards distinct talents — discover yours with clarity.”',
  40: '“Leadership is not about a title; it is about understanding how you move people and tasks.”',
  41: '“How we process thoughts determines how swiftly our ideas become action.”',
  42: '“Our five senses are the five gateways through which the world awakens the mind.”',
  43: '“I can accept failure, everyone fails at something. But I can’t accept not trying.” — Michael Jordan',
};

export const INDEX_ENTRIES: Array<{ page: number; title: string }> = [
  { page: 1, title: 'WELCOME' },
  { page: 2, title: 'BE WHAT YOU WANT TO BE' },
  { page: 3, title: 'HOW TO INTERPRET THIS REPORT' },
  { page: 4, title: 'SYNOPSIS' },
  { page: 5, title: 'INBORN PERSONALITY AND BEHAVIOUR' },
  { page: 6, title: 'PERSONALITY AND BEHAVIOUR' },
  { page: 8, title: 'SWOT ANALYSIS' },
  { page: 9, title: 'RELATIONSHIP COMPATIBILITY' },
  { page: 11, title: 'R.I.A.S.E.C. THEORY OF PERSONALITY' },
  { page: 14, title: 'BRAIN DOMINANCE' },
  { page: 15, title: 'CENTRAL NERVOUS SYSTEM AND BRAIN LOBES' },
  { page: 16, title: 'SPLIT LOBES READING' },
  { page: 17, title: 'INBORN POTENTIAL - TRC' },
  { page: 18, title: 'YOUR LEARNING SENSITIVITY - ATD' },
  { page: 20, title: 'LEARNING COMMUNICATION & ACQUIRING METHOD' },
  { page: 22, title: 'PREFERRED LEARNING STYLE' },
  { page: 24, title: 'MULTIPLE QUOTIENTS' },
  { page: 25, title: 'MULTIPLE INTELLIGENCE' },
  { page: 34, title: "MCKENZIE'S THEORY" },
  { page: 35, title: 'EXTRA CURRICULAR ACTIVITIES' },
  { page: 36, title: 'STREAM SELECTION' },
  { page: 37, title: 'CAREER DOMAIN BY MULTIPLE INTELLIGENCE' },
  { page: 38, title: 'CAREER GUIDE (AS PER MULTIPLE INTELLIGENCE)' },
  { page: 40, title: 'LEADERSHIP STYLE' },
  { page: 41, title: 'THOUGHT PROCESS' },
  { page: 42, title: 'MAKING SENSE' },
  { page: 43, title: 'REPORT SUMMARY' },
];

export const PAGE1_DISCLAIMER =
  'The results obtained in this report are based on analysis of finger print samples submitted to us by the individual out of his/ her free will and consent to undergo such analysis, or the child under supervision and permission of his parents or guardian. It is also understood that these fingerprints are used only for analyzing and preparing this report and these fingerprints are neither to be used for any other purpose nor are stored with us in any form. The DMIT Report cannot reveal the impact or implications of any acquired knowledge or skill of a person. The results are only an indicator of inborn potential and talents in various areas based on scientific research of Dermatoglyphics. The results do not guarantee success in specific field. Success or failure in any field/ subject purely depends upon individual efforts and various external factors. The decision to follow any instruction, advise, suggestion or recommendation completely depends upon the candidate/ guardian and he/ she will be solely responsible for the consequences of the same. We as an organization or any of its authorized representative shall in no case be liable for any consequences under any circumstance or failure in any particular course of study or activity recommended in the Report. So, before taking any crucial decision it is recommended that you match the results with your own observation and experience and consult your family Doctor, Psychiatrist or Psychologist, if required.';

export const PAGE2_LETTER_PARAGRAPHS = [
  'At the outset, let us take this opportunity to congratulate you for taking the decision of going for Dermatoglyphics Multiple Intelligence & Innate Analysis, Congratulations!',
  'We strongly believe that every human being is born with an Inborn Talent and Multiple Intelligences and if one is able to identify his/her inborn talent then he/she can build upon it and can surely excel in life. However, most people fail to identify their inborn talent due to which they take wrong decisions in selecting their career and extra-curricular activities. This analysis will clearly highlight your inborn talent, multiple intelligences, preferred learning style, level of various quotients, personality trait and behavior, your strengths & weaknesses and also the way to develop the desired intelligence. This analysis discloses the inborn qualities, however, over a period of time, with great efforts one can acquire the desired skills but there will not be a great difference between inborn and acquired skills.',
  "According to Dr. Albert Einstein, everyone is a Genius but if you judge a fish on its ability to climb a tree, it will live its whole life believing it is a stupid. We urge you to understand that everyone has a different ability or particular talent. Often, comparing yourself to someone else's abilities might mean overlooking what you are naturally more suited towards doing. In other words, stop being a fish trying to climb a tree and embrace your fishiness. The point is that we're not all made to be theoretical physicists. Aim for what you're good at, work hard for what you want, and don't beat yourself up when you can't do everything perfectly.",
  'Once again, we personally thank you and congratulate you for taking this decision. We assure you that you will have a wonderful and unforgettable, pleasant experience with us.',
];

export const PAGE3_INTERPRET_POINTS = [
  '1. Check your personal details and ensure that you are holding the correct Report.',
  "2. Make yourself aware of all the terminologies used in the Report and consult our expert Counselors to understand the various concepts and theories to their truest sense. Don't get misled by any half-truth or wrong notions or ideas.",
  '3. This Report is neither a result of any magic nor any form of fortune telling. Dermatoglyphics refers to the branch of science which studies the patterns of skin (dermal) ridges present on human fingers. These patterns are unique to every individual. DMIT is purely an assessment system; developed by scientists and experts based on years of research on genetics, embryology, dermatoglyphics, neuroscience and pediatric psychology through methods of observation, record comparison and summarization in combination with clinical experience.',
  '4. There is no shortcut to success. Your success will depend on your actions and hard-work and your actions/hard-work will depend mostly on your perceptions about yourself – how well you know yourself. If this report indicates higher intelligence and strong areas in some specific fields or subjects it does not mean you will be successful without making any effort or without proper training or guidance in that specific field. Similarly lower intelligence and weaker areas do not imply that you cannot work and will be a failure in that specific field. This means that one should pay more attention to develop the potentials in that specific field.',
];

export const PAGE3_MESSAGE_TO_PARENTS = [
  "At the end, we would like to convey our message to all the parents and educators that the aim of this test is to help and guide you in knowing your child's inborn intelligences, but besides inborn intelligences, success and failure of your children will also depend on a multitude of factors like knowledge acquired, kind of guidance and training they go through, the environment they grow up with, opportunities available to them and of course the amount of their hard-work and persistence. So, it is our sincere request to all of you to observe your children more closely and always refer or relate the results of the report to satisfy yourself before taking any action or discussion with your children in the process of zeroing down their career options. This report is designed to expand your options, not to limit them, thereby providing you multiple avenues to choose and explore. So it is recommended not to focus on finding a perfect career, rather encourage your children to participate in activities corresponding to their personal characteristics, interests and preferences and then guide them to set their own goals to enhance their true inner potential and gift them happier and stress free lives.",
  "So, let's work together and share the responsibility to provide the best of the tools available to your child – a genius just waiting to be discovered!",
];

export const DISC_PAGE5_INTRO =
  "Dr. William Moulton Marston was a psychologist and an anthropologer who after studying thousands of human behaviors and their personalities, developed the concept of DISC profile. After many years of research he submitted thesis in late 1920's which divides the human personalities into 4 categories i.e. D for Dominant, I for Influential, S for Steady and C for Compliant (or DISC for short). DISC profile has been in use for many years for multiple purposes like sales, marketing, management, HR, alliances etc. Over the years, different versions of the same theory have been developed including BEST (Bold - Expressive - Sympathetic - Technical). Later on another scientist, Dr. Gary Couture added bird profiling to the same theory - Eagle, Peacock, Dove and Owl and it became very popular worldwide.";

export const DISC_BIRD_SUMMARIES: Array<{
  key: BirdKey;
  tickLabel: string;
  heading: string;
  text: string;
}> = [
  {
    key: 'eagle',
    tickLabel: 'Eagle',
    heading: 'EAGLE: DOMINANT',
    text: 'Eagles are dominant, they have an eye on targets and opportunities, they are task-oriented. Such individuals are stimulated by challenges and are known to be decisive, direct, blunt and often even stubborn. Eagles are natural achievers. They are go-getters and opportunists. They could sometimes also be insensitive to others’ needs. One of the biggest risks with these people is that they may lose sight of the big picture.',
  },
  {
    key: 'peacock',
    tickLabel: 'Peacock',
    heading: 'PEACOCK: INFLUENTIAL',
    text: 'Peacocks are individuals who love to talk; they enjoy being the centre of attention, are often passionate and enthusiastic. They are happy go lucky and extremely optimistic. Peacock styled personalities are often accused of talking too much, and one of their biggest weaknesses is that they aren’t good with detail and time-management.',
  },
  {
    key: 'dove',
    tickLabel: 'Dove',
    heading: 'DOVE: STEADY',
    text: 'The dove personality individuals are people-orientated, loyal, friendly, extremely diligent and hard working. They are great team players. They tend to avoid changes, conflict or confrontation, they avoid taking risk and aren’t really overly assertive. They are possessive by nature; for them relationships come first and take precedence over everything else including tasks. Even after they have decided, they tend to take time to execute especially when relationship is at question.',
  },
  {
    key: 'owl',
    tickLabel: 'Owl',
    heading: 'OWL: COMPLIANT',
    text: 'The owl influenced individuals are compliant. They can be identified as individuals who are logical, mathematical, methodical at all times and sometimes can be seen as perfectionists. The owl can be slow to make decisions and inflexible if rules and logic says otherwise. Owls are not big risk takers but love details.',
  },
];

export const PERSONALITY_PROFILES: Record<BirdKey, PersonalityFullProfile> = {
  eagle: {
    key: 'eagle',
    birdName: 'EAGLE',
    discName: 'Dominant',
    subtitle: 'TASK ORIENTED',
    letters: ['E', 'A', 'G', 'L', 'E'],
    typicalBehaviour: [
      'Eagles are independent, ambitious and task-oriented people and like to do things "in their own way".',
      'They are bold, fast-paced, energetic, dominant, forceful, highly analytical, accountable and decisive.',
      "Goal setting is 'natural' to them. They are authoritative, controlling, daring, strong-willed, determined, direct, forthright, demanding and self-confident.",
      'They are motivated by challenges, power, winning, competition, and success — a natural leader.',
      'They are not afraid of failure and just see it as a challenge to bounce back.',
      'They value competence, action, concrete results, and personal freedom. They prioritise taking action.',
      'They are persistent in achieving goals, even if it means making personal sacrifices to get there.',
      'They like being productive and making progress. They are natural achievers and place an emphasis on shaping environment by overcoming opposition to accomplish the result.',
    ],
    extremeBehaviour: [
      'They may be blunt, stubborn, can lose sight of the big picture and can be insensitive to other needs.',
      'They are dominating, demanding, aggressive, pushy, impatient and volatile.',
      'They are autocratic, argumentative, controlling, dictatorial and judgmental.',
      'They are poor listener, abrasive, irritable and belligerent.',
      'Eagle influenced personalities are power-hungry, ruthless, egocentric, unpredictable and paranoid.',
    ],
    whatDesire:
      'Eagles love to accept challenges, create action and achieve results. They are driven to overcome opposition in order to accomplish goals. They are quick to seize opportunities that allow them to assume control of their environment. If they know that there are rewards and recognition available for those who produce the best results, they will be among the top performers. In pursuing their goals, Eagles sometimes regard the opinions of others as obstacles rather than helpful suggestions. They possess a remarkable ability to thrive in difficult and demanding environments.',
    whatTurnsOff:
      "Eagles are irritated by anything that they perceive to be a waste of their time. They have little tolerance for long, repetitive discussions, particularly when firm decisions are not reached so that tasks can get underway immediately. It is best not to mention anything to Eagles which can't or won't take place until well into the future, because they will become frustrated if they can't start on it right away. Plan ahead what you want to communicate to Eagles, and say it as briefly and to the point as possible. Avoid telling Eagles more details than they actually want or need to know — it frustrates them to have to read through apparently irrelevant information to get to the bottom line of any message.",
    love: 'Having authority, lots of action, challenges, being the best, making decisions, deadlines, goals, public recognition, responsibility, competition, independence, important tasks, negotiating, opportunities to gain status, practicality, power and control, productivity, speed, taking charge, winning, leadership roles.',
    hate: 'Indecision, slow-pace, bureaucracy, excuses, small talk, irresponsibility, dependence, lack of initiative, overly sensitive people, apathy, irrelevant information, long-explanations, having little to do, delay in decision making, having to follow orders, close supervision, obstructive practices, self-pity.',
    motivatedBy:
      'Competition — real or imagined, important goals that must be met within a deadline, roles to keep them challenged and busy, authority to negotiate and make some decisions, independence, tough assignments, leadership roles — formal and informal, opportunities to achieve success.',
    preferTo:
      'Have the authority to take the decisions necessary to achieve goals, solve problems physically, work without a lot of assistance, handle strong pressures, meet tight deadlines, get right to the bottom line, being given and giving clear instructions, negotiate conditions, break rules if necessary, live and work in an environment that allows them to be in control and create results.',
    watchOutFor: [
      'You may lose sight of the big picture.',
      'You may not pay enough attention to the details, leading to lack of adequate planning.',
      'You may choose goals for the thrill or from being impulsive, rather than well thought out goals.',
      'You can be inflexible, impatient and easily bored with details, which can make you take needless risks.',
      'You can be stubborn and sometimes too confident for your own good.',
    ],
    successTips: [
      'Use your natural goal setting ability to your advantage — write them and take the time to plan properly.',
      'Regularly review your "big picture" and make sure that you are still heading there.',
      'Be flexible enough to change your track if necessary. A change in plan is not a failure.',
      "Consider other people's feelings and let them help you achieve.",
      'As an eagle you will find success because of your own natural ambition, drive and motivation.',
    ],
    swot: {
      S: ['Goal Oriented', 'Target Centric', 'Decisive', 'Independent', 'Bold'],
      W: ['Aggressive', 'Egoistic', 'Rigid', 'My way or highway', 'Loose big picture'],
      O: ['Visionary', "Can see what others aren't able to", 'Can lead', 'Can motivate others'],
      T: ['Insensitive to others feelings', 'Ignore relationship', 'High risk taker', 'Isolation approach'],
    },
    relationships: {
      eagle: {
        summary:
          'Both will have conflict if there is a situation that calls for control. Both will get along well with each other because both are proactive as long as they do not share same space. Both will give importance to their tasks because both would be result oriented. Both will complete work on time and hence one can expect better performance from them.',
        tip: "Eagles will be challenged by other Eagles. This can either work really well, with both Eagles feeding off each other's motivation and energy - or it can be a battle of eagle-egos! If you are trying to build a relationship with an Eagle - be assertive! Encourage them to learn to listen and pay attention to details.",
      },
      peacock: {
        summary:
          'Both would be good in sharing their ideas with each other, so there will be a good relationship between them. Conflict will arise when and if there is a delay in "Peacock\'s" work or if there is no strict deadline in Eagle\'s Work. "Peacock" can get advise from Eagle because Peacock would be highly impulsive and Eagle should not influence "Peacock" to do things. Conflict will occur because "Eagle" tend to be in control but "Peacock" tend to be free of Control.',
        tip: 'If you are trying to build a relationship with a Peacock - be social, but help them control their talking! Help them be more objective and manage their time, and get them to pay more attention to details by discussing the details with them. Off the work, allow Peacock to share some lighter moments with Jokes and humours and discuss off-the-wall ideas.',
      },
      owl: {
        summary:
          'Both will be task oriented and hence their motto will be "Work Done" so they can understand one another well. While executing a task, owl and eagle are the ideal combination, an employer\'s delight. Conflict will arise because of "Owl\'s" low risk attitude and "Eagle\'s" High Risk Attitude at work Place.',
        tip: 'If you are trying to build a relationship with an owl - Show interest in their logical explanations of things and encourage them to take action and be more decisive. "Eagle" will adjust owl to get the result. "Owl" can improve little bit on his speed to cope-up with "Eagle". Both will have a deadline to complete their Tasks.',
      },
      dove: {
        summary:
          'There are chance of conflicts because both are completely different and opposite behaviours. For Example "Eagle" will like challenges and "Dove" does not like challenges. Eagle will be fast in his activity but "Dove" tends to be slow in his activity. "Eagle" would be goal oriented but "Dove" will be people oriented. To avoid conflict, one should adjust with the other type else both cannot expect a good relationship with each other.',
        tip: "Eagles and Doves are good for each other as long as Dove don't get too intimidated. Dove can encourage Eagles to be more sensitive to the needs of others, and Eagle can encourage Dove to be more assertive and decisive. If you're trying to build a relationship with a Dove - Give them understanding, patience and attention, and be sensitive of their feelings. And if you are working with them, make sure you give enough lead time on tasks and help them set deadlines.",
      },
    },
    workplaceTip:
      "Take the time to develop your relationship with the co-workers – catch up for coffee, give them a quick phone call or send them an email on a topic they’re interested in • Show genuine interest in their interests – their kids, hobbies, sports. This is also a good practice to start a conversation the next time you see them • NEVER criticise their kids, hobbies, partner or home • If you say you’re going to do something – do it! and if you don’t do it – apologise! • Don’t be tempted to gossip about other people – they will lose trust in you and wonder whether you gossip about them behind their backs too • Call them up if they are absent for long due to illness or any other family emergency • If you don’t like some people, remember you still have to work with them! Resist the urge to be negative every time you behave around this person – treat them with respect and honesty about their beliefs. It's not worthwhile pursuing a happy-daisy relationship but on break or free time perhaps you may take some time out to discuss with them the obvious differences the two of you have and resolve a way of working through the issues.",
  },
  peacock: {
    key: 'peacock',
    birdName: 'PEACOCK',
    discName: 'Influential',
    subtitle: 'INFLUENTIAL',
    letters: ['P', 'E', 'A', 'C', 'O', 'C', 'K'],
    typicalBehaviour: [
      'The showy peacock loves talking, being the centre of attention.',
      'They have passion/ enthusiasm and is happy/ optimistic. They like to be centre of attention.',
      "They can be accused of talking too much, and aren't good with detail or time-control, they like to express a lot and sometime does not give chance to other person to speak.",
      'They are enthusiastic, influential, optimistic, passionate and people-orientated, and a charismatic leader.',
      'They continually seek new opportunities and experiences following your passions.',
      'They enjoy the journey as much as the result.',
      'They can take big risks for excitement and driven by passion — you dream big.',
      'They are flexible and open-minded and tend to notice and seize opportunities.',
    ],
    extremeBehaviour: [
      'They place an emphasis on shaping the environment by influencing or persuading others.',
      'They are motivated by social recognition, group activities, and relationships.',
      'They prioritizes taking action, collaboration, and expressing enthusiasm.',
      'They described as convincing, magnetic, enthusiasm, warm, trusting and optimistic.',
      'May be limited by being impulsive and disorganized and having lack of follow-through.',
    ],
    whatDesire:
      'Peacocks follow-through completely when engaged, they gather insights and speak enthusiastically and candidly. They stay inspired for long periods when surrounded by encouragement. They value coaching and counselling, freedom of expression and democratic relationships.',
    whatTurnsOff:
      "Peacocks are irritated when they find that people are not listening and not taking interests in them. If somebody is not allowing them to speak and makes them feel low they get turned off. When communicating with them share your experiences, allow them time to ask questions and talk themselves, focus on the positives, avoid overloading them with details, and don't interrupt them. Whenever listening to a Peacock personality type show them that people are interested in taking their advice and let them speak.",
    love: 'Promoter, Persuader, Counsellor, Appraiser, Energizing, Pioneering, Affirming, Victory with flair, Friendship and happiness, Authority and prestige status symbols, Popularity.',
    hate: 'Loss of influence, disapproval and being ignored, pinpointing their mistakes in front of other people.',
    motivatedBy:
      'Convincing - They feel motivated when an independent role is given to them where they can use their convincing, persuading and influencing skills. With the help of others through their "people-oriented" nature, they shine brightly. Also motivated by having fun, being popular and social.',
    preferTo:
      'Try to build relations and create a friendly environment. They value human relations.',
    watchOutFor: [
      "You tend to value fulfilment over achievement, so often don't achieve specific goals.",
      'You like to focus on the big picture, but often get lost in the details because of lack of planning.',
      'You are not good at being thorough or sticking to details.',
      "You don't like structure, may be impulsive, bored by details and easily lose interest/ get distracted.",
      'When the going gets tough, you are likely to give up and move on to something else.',
    ],
    successTips: [
      'Use your ability to see the big picture, but be diligent in planning so that you can achieve your goals.',
      'Break down your big picture into smaller more manageable goals to help you see the way to an end.',
      'You need to prioritize and focus your time and energy on a smaller number of goals.',
      'Continue to notice the opportunities open to you, but always do this in context of the big picture.',
      'As a peacock you will find success following your passion and maintaining your positive approach to life.',
      'Recruit other people using your natural enthusiasm to help you achieve your goals.',
    ],
    swot: {
      S: ['Enthusiasm', 'Energy', 'Attention seeker', 'Cheerfulness', 'Unlimited potential'],
      W: ['Need push', 'Time management', 'Organizing, planning', 'Talkative', 'Fear of losing'],
      O: ['Lively', 'Can enhance the relationship', 'People like them', 'Centre of attention'],
      T: ['Lack of management', 'Think from heart', 'Unable to foresee', 'They live in today'],
    },
    relationships: {
      eagle: {
        summary:
          'The Peacock is excitement seeker, high assertive and lively, whereas Eagle is result seeker, high assertive and focused. Therefore both would be good in sharing their ideas with each other. So there will be a good relationship between them. Conflict arises when Eagle finds Peacock over-committing and exaggerating just to keep people motivated.',
        tip: 'Eagle are Task Oriented and Peacock are People oriented; their ways of working and dealing with people are entirely different. Eagles and Peacocks make an effective good-cop / task-driver team when Peacock clearly discusses with Eagles what should be committed and what can be delivered.',
      },
      peacock: {
        summary:
          "Peacocks often think that other peacocks talk too much - that's the pot calling the kettle black! Peacocks working together will often get distracted by socializing and it's almost impossible to keep them on task without clear milestones.",
        tip: 'It is always best to divide tasks between two Peacocks and make sure there is nothing overlapping. Their way of convincing people is energizing; one Peacock should encourage structure without dampening the other Peacock’s spark.',
      },
      owl: {
        summary:
          "The Peacock is excitement seeker, high assertive and expressive, whereas Owl is detail seeker, less assertive and rational. Therefore both will form a good team if they are flexible with one another. Owl can help Peacock while making decisions because Peacock tends to act emotionally rather than rationally.",
        tip: 'Peacock is people oriented and Owl is task oriented. Peacock has energy and enthusiasm to take up new activities, while Owl seeks details, spots problems and brings persistence in action — hence both provide great results when combined.',
      },
      dove: {
        summary:
          "The Peacock is excitement seeker and expressive, whereas Dove is harmony seeker and empathetic. Therefore both are people oriented and will enjoy working together without communication gaps. Conflicts occur when there is instability in Peacock's plan.",
        tip: 'Both are people oriented and enjoy harmony. Working together, give Peacock space to energize the vision while honoring Dove’s steady rhythm and helping anchor plans into clear deliverables.',
      },
    },
    workplaceTip:
      "Take the time to develop your relationship with the co-workers – catch up for coffee, give them a quick phone call or send them an email on a topic they’re interested in • Show genuine interest in their interests – their kids, hobbies, sports. This is also a good practice to start a conversation the next time you see them • NEVER criticise their kids, hobbies, partner or home • If you say you’re going to do something – do it! and if you don’t do it – apologise! • Don’t be tempted to gossip about other people – they will lose trust in you and wonder whether you gossip about them behind their backs too • Call them up if they are absent for long due to illness or any other family emergency • If you don’t like some people, remember you still have to work with them! Resist the urge to be negative every time you behave around this person – treat them with respect and honesty about their beliefs. It's not worthwhile pursuing a happy-daisy relationship but on break or free time perhaps you may take some time out to discuss with them the obvious differences the two of you have and resolve a way of working through the issues.",
  },
  dove: {
    key: 'dove',
    birdName: 'DOVE',
    discName: 'Steady',
    subtitle: 'PEOPLE ORIENTED',
    letters: ['D', 'O', 'V', 'E'],
    typicalBehaviour: [
      'Dove is a symbol of peace, emphasis on cooperating with others to carry out a task.',
      'Basically they are easy going, friendly and likable. They are supportive, sensitive and submissive.',
      'Dove personalities are tender hearted and sympathetic and tend to think with emotions. They are kind, generous, helpful and hospitable.',
      'Dove play an important role in life because they are responsible for growth and development of the ideas.',
      'They are loyal, caring and understanding. They are patient, humble and good listeners.',
      "Typically Dove personalities like to play safe and don't like to take risk. They tend to avoid conflicts.",
      'Often go with the flow rather than to be assertive in their needs.',
      'They are slow-paced and enjoy a laid back attitude, they are fun loving by nature and adjust as per circumstances.',
    ],
    extremeBehaviour: [
      'They are dependent and shy and often unassertive and meek.',
      'They are clinging and possessive. They are soft, over-sensitive and get hurt easily.',
      'They are insecure, complaining and become over-anxious to please others.',
      'They are vulnerable, easily intimidated and distressed.',
      'They are procrastinating, lackadaisical and take time to act.',
    ],
    whatDesire:
      'Doves are team players who have a desire to maintain stability in a group, even if it means sacrificing their own personal goals. They are happy to follow plans as part of a team. They are driven by harmony, agreement and loyalty. They do well in handling routine matters. Change, therefore, is unwelcome. They enjoy helping other people succeed. They are good at building relationships and networking is the key to their success. They get fulfilment from satisfying social needs like friendship, sense of belonging and community service. They are motivated by relationships, shared goals, community service and the common good.',
    whatTurnsOff:
      'Doves are turned off by anything which they perceive as rude or insensitive. They have little tolerance for aggressive, self-centred behaviour, particularly when it can hurt or embarrass others. Dove needs acceptance and assurance. They struggle when dealing with fear of conflict and/ or the loss of a stable environment. Should conflict exist they tend to become distressed and prone to worry or anxiety. It is best not to rush Dove. They function best in an easy-going, low-key environment where they can take their time to make decisions. They tend to seek a compromise or avoid making a difficult decision. Dove puts people first, so it is important to communicate with them in a warm and friendly manner.',
    love: 'Stability, co-operation, team work, pleasant people, helping others, camaraderie, loyalty/ trust, emotional support, harmony, few pressures, relationships, slow pace, kindness, teaching and counselling, feeling needed, resolving conflicts, communication, routine, friendliness, being valued, encouragement, low stress.',
    hate: 'Change, aggressive behaviour, feeling excluded, lack of teamwork, conflict, fast pace, negative attitude, competition, isolation, impatience, heavy responsibilities, deadlines, making decisions, being put in the spotlight, insensitivity, uncooperativeness, pressure, rudeness, controversy, work overload.',
    motivatedBy:
      'Being valued, shared values, selling something they believe in, democratic processes, feeling part of a united team, working together cooperatively, opportunities to be of genuine help, being around positive people, people who need and appreciate them, helping others, helping resolve conflict.',
    preferTo:
      "Feel comfortable and secure, be quiet, friendly and responsible, offer their services to solve people's problems. Talk with close friends, please others, make other people feel good, give credit to those who deserve it, be supportive and generous, take their time and work at a steady pace, be loyal and reliable, live and work in an environment that is stable and secure and where they don’t have to make difficult decisions.",
    watchOutFor: [
      'You are not a natural goal setter and focus more on the needs of others than your own.',
      'If you set goals, they are likely to be based on opinions of other people you respect than as per your strengths.',
      'You have difficulty in confronting problems and asserting yourself.',
      'You tend to avoid conflict and risk taking, particularly on your own. You tend to resist change.',
      'You are not a good planner and particularly do not like detail.',
    ],
    successTips: [
      'Think about yourself for a change and put your needs first. What do YOU want?',
      'Do not be influenced by others in setting your goals – the goals need to be yours and yours alone.',
      'Make sure you are diligent in asking — Why do I want to achieve this goal?',
      'The answer should NOT be — because so-and-so said I should.',
      'Don’t sacrifice your own goals to keep someone else happy.',
    ],
    swot: {
      S: [
        'Highly adjusting Nature',
        'Relationship Oriented-Leadership Style',
        'Excellent Team Player',
        'Good Listener, Supportive',
        'Interactive, Kind Hearted',
        'Likes Stability',
      ],
      W: [
        'Emotional, Lack of Goal & Aim',
        'Too wide range of Interests',
        'Lack of Individualism, Avoid changes',
        'Feels Insecure towards Challenges',
        'Easily Affected by environment',
        'Can be exploited',
        'Need Role model',
      ],
      O: [
        'Can bring & bind people together',
        'Conducive for business environment',
        'Best in handling conflict management',
        'Can Build Teams',
        'Need Human Capital for Successful ventures',
      ],
      T: [
        'Indecisive during crisis',
        'Non Risk Taking Attitude',
        'Unable to foresee',
        'May Lose Opportunities',
        'Caring too much for others',
        'Think from Heart',
      ],
    },
    relationships: {
      eagle: {
        summary:
          'There are chances of conflict because both are of completely different and opposite behaviours. For example "Eagle" will like challenges but "Dove" does not like challenges. "Eagle" will be fast in his activity but "Dove" tends to be slow in his activity. "Eagle" would be goal oriented but "Dove" will be people oriented. To avoid conflict, one should adjust with the other type else both cannot expect a good relationship with each other.',
        tip: 'Doves and Eagles are good for each other as long as Doves don’t get too intimidated. Doves can encourage Eagles to be more sensitive to the needs of others, and Eagles can encourage Doves to be more assertive and decisive. If you’re trying to build a relationship with an Eagle – be assertive! Encourage them to learn to listen and pay attention to detail. While working with Eagle, you need to co-operate with speed and sincerity.',
      },
      peacock: {
        summary:
          'Both would be people oriented hence they will enjoy working together. Both will share their ideas with one another hence there will not be any communication gap between them. Both tend to have effective relationships because both are outgoing, but conflicts will occur when there is any instability in "Peacock\'s" plan. "Dove" will give up things easily to "Peacock".',
        tip: 'Working together you two need to be more focused on timely completion of tasks. If you’re trying to build a relationship with a Peacock – be social, but help them control their talking! Help them be more objective and manage their time, and get them to pay more attention to detail by discussing the detail with them. Off the work, allow Peacock to share some lighter moments with jokes and humours and discuss off-the-wall ideas.',
      },
      owl: {
        summary:
          'Both will be quiet and low assertive and hence they can get along well with each other. To avoid conflict, "Owl" can allow "Dove" while taking any decisions and "Dove" can accept any changes which are made by "Owl".',
        tip: 'If you’re trying to build a relationship with an Owl – show interest in their logical explanations of things and encourage them to take action and be more decisive. While dealing with Owl, you need to co-operate with sincerity and action and update with information on the progress of the work.',
      },
      dove: {
        summary:
          "You both would be highly people oriented. You two will get along well with each other. But you both tend to be very slow when at work. Both would like to do routine things. Both would be easily influenced by environment. Both would like to communicate with each other because both are team players, but they’ll both end up sitting in the same comfort zone if you let them! Doves won’t challenge each other to do better – they’ll just retreat into their own little world and talk about how they feel.",
        tip: 'At workplace you both need to be task oriented. If you’re trying to build a relationship with a Dove – give them understanding, patience and attention, and be sensitive of their feelings. And if you are working with them, make sure you give them enough lead time on tasks and help them set deadlines.',
      },
    },
    workplaceTip:
      "Take the time to develop your relationship with the co-workers – catch up for coffee, give them a quick phone call or send them an email on a topic they’re interested in • Show genuine interest in their interests – their kids, hobbies, sports. This is also a good practice to start a conversation the next time you see them • NEVER criticise their kids, hobbies, partner or home • If you say you’re going to do something – do it! and if you don’t do it – apologise! • Don’t be tempted to gossip about other people – they will lose trust in you and wonder whether you gossip about them behind their backs too • Call them up if they are absent for long due to illness or any other family emergency • If you don’t like some people, remember you still have to work with them! Resist the urge to be negative every time you behave around this person – treat them with respect and honesty about their beliefs. It's not worthwhile pursuing a happy-daisy relationship but on break or free time perhaps you may take some time out to discuss with them the obvious differences the two of you have and resolve a way of working through the issues.",
  },
  owl: {
    key: 'owl',
    birdName: 'OWL',
    discName: 'Compliant',
    subtitle: 'ANALYTICAL',
    letters: ['O', 'W', 'L'],
    typicalBehaviour: [
      'The Wise OWL is logical, mathematical minded, methodical.',
      'Seen as perfectionist. Owl can be slow to make decisions and inflexible if rules and logic says otherwise.',
      'Not a big Risk taker but love details. Like to analyse things, logically connect events, goes inside details and situation to come to a conclusion.',
      'Naturally curious and interested in gaining knowledge and becoming an expert.',
      'They are thorough, meticulous, accurate, reliable, logical and good with details.',
      'They like rules, procedures and structure and are careful & cautious planner.',
      'They think thoroughly to minimize risk and the chance of things going wrong.',
      'Like being prepared and being in control through preparation and planning. They want to make themselves expert in their field and have curiosity in learning.',
    ],
    extremeBehaviour: [
      'Focus on Facts and Details, patient, persistent and diplomatic.',
      'Owl will find success through expertise, logical approach and expert knowledge.',
      'Use your methodical nature to work through the goal setting process and focus on the right target.',
      'Generally get along with other people, but have high expectations of their abilities.',
      'Motivated by Knowledge, Expertise and logic.',
    ],
    whatDesire:
      'Owl loves detail and likes to read specifications and manuals. They value process oriented approach and take step by step decision based on logical sequence. Their success doesn\'t always translate into financial rewards, but invariably satisfies their need to impart their wisdom to others. Sometimes people think they are slow but actually they think differently and analyse other aspects of problem which others missed. They believe in doing the job right rather than doing right job. They are responsible people and quality matters a lot to them.',
    whatTurnsOff:
      'Owls feel irritated when proper analysis time is not given. They like to hole up in a quiet working environment so that they can plan; they are not impulsive. Owls espouse reasoned fairness, think logically, and argue persuasively. They dislike if somebody gives them time-bound assignments in which timeframe is not given as per their planned activities. They need proper tools and time to perform at their best.',
    love: 'Objective Thinker, Perfectionist, Practitioner, Sharp observation, Detail Oriented, Logical Decision Maker, quiet environment where people don’t interrupt them much. A conscientious worker, an owl takes responsibilities seriously.',
    hate: 'Working in a haphazard way, unstructured and unplanned. They think proper planning is required before starting a new work.',
    motivatedBy:
      'Opportunities to gain knowledge, showing their expertise, quality work. They believe thorough knowledge is required before starting a work. It is always better to give a required amount of time to learn, check confidence and discuss before assigning a new work.',
    preferTo:
      'Unique accomplishment, correctness, Stability, Predictable accomplishment, Personal Growth. Believe in taking and giving responsibilities and expect quality from others.',
    watchOutFor: [
      'Tend to focus too much on details, and lose sight of Big Picture.',
      'Tend to plan everything to the extreme, taking too long to plan and not enough time to Act.',
      'Perfectionist, focusing on doing the job right, rather than doing the right job.',
      'Don’t like stepping out of comfort zone or taking risks because you don’t feel fully prepared.',
      'Always feel that you have your own working style and prefer to work alone. Try to Mingle with team.',
    ],
    successTips: [
      "Don't get bogged down to details. Know your 'Big Picture', your goal in life, and always keep this in mind.",
      "Don't be afraid of trying something new. Get out of your comfort zone to reach your full potential.",
      "Don't be afraid of failing - use your analytical skills to work out why you failed and ready for next attempt.",
      'Just do It! Once you have a plan, start acting on it. You can perfect it as you go.',
      'Fix a timeline to start a work and work as per deadline. Keep milestone in mind while working on quality.',
    ],
    swot: {
      S: ['Analytical Style', 'Observation Skills', 'Perfectionist', 'Focus on accuracy', 'Logical thoughts'],
      W: ['Take longer time to take a decision', 'Dual thought', 'Consider even the minute fault'],
      O: ['Perfectionist', 'Rational approach', 'Rule setter', 'Compliance officer', 'Can control the work'],
      T: ['Fussy approach', "Don't simplify situation easily", 'Doing job right, rather than doing right job'],
    },
    relationships: {
      eagle: {
        summary:
          "There are few chances of conflicts where Owl would be working on the task to complete it with perfection, whereas Eagle would be looking to get it completed as per timeframe. Conflict comes because of Owl's low risk attitude and Eagle's risk taker, fast paced attitude. Owl is detail conscious while Eagle moves quickly to action — making them complementary strengths.",
        tip: 'Owl Personality and Eagle Personality both are Task Oriented however they differ in implementation. It is better for Owls to discuss details of task and clearly communicate timeframes to Eagles, while Eagles benefit from keeping an Owl close for critical quality judgement.',
      },
      peacock: {
        summary:
          'Owl can help Peacock while making any decisions because Peacock tends to act emotionally rather than rationally. Peacock is people oriented and Owl is task oriented. Peacock has energy and enthusiasm to take up new activities, while Owl seeks details and persistence in action.',
        tip: 'The Peacock is excitement seeker whereas Owl is detail seeker. If preparing a group for a task, Peacock should motivate them and Owl gives them the detail plan and asks them to execute. Together these two personalities maximize group productivity.',
      },
      owl: {
        summary:
          'Owls work well together until they disagree with another Owl over a technical issue. Because Owls are naturally logical thinkers, analytical in approach and tend to be Perfectionists, it is difficult for them to accept that there may be another logical explanation for something.',
        tip: 'Both would like to follow strict rules for getting better results and hence both will maintain an effective relationship with each other. Both analyze data carefully before making decisions and expect high performance from themselves and others.',
      },
      dove: {
        summary:
          'The Owl is detail seeker, low assertive and analytical, whereas Dove is harmony seeker, less assertive and high emotionality. Both can get along well with each other because Dove sees the big-picture while Owl focuses on facts. Owl can support Dove during decisions and Dove smoothly adapts to Owl’s structured improvements.',
        tip: 'If you’re trying to build a relationship with a Dove – show interest in their people-oriented approach. Make them comfortable and allow them to express themselves gently.',
      },
    },
    workplaceTip:
      "Take the time to develop your relationship with the co-workers – catch up for coffee, give them a quick phone call or send them an email on a topic they’re interested in • Show genuine interest in their interests – their kids, hobbies, sports. This is also a good practice to start a conversation the next time you see them • NEVER criticise their kids, hobbies, partner or home • If you say you’re going to do something – do it! and if you don’t do it – apologise! • Don’t be tempted to gossip about other people – they will lose trust in you and wonder whether you gossip about them behind their backs too • Call them up if they are absent for long due to illness or any other family emergency • If you don’t like some people, remember you still have to work with them! Resist the urge to be negative every time you behave around this person – treat them with respect and honesty about their beliefs. It's not worthwhile pursuing a happy-daisy relationship but on break or free time perhaps you may take some time out to discuss with them the obvious differences the two of you have and resolve a way of working through the issues.",
  },
};

export const RIASEC_INTRO_PARAS = [
  "Holland Codes represent a set of personality types described in a theory of careers and vocational choice formulated by Psychologist John L. Holland. Holland's Theory argued that 'the choice of a vocation is an expression of personality' and that the six factor typology he articulated could be used to describe both persons and work environments. His typology provides an interpretative structure for a number of different vocational interest surveys, including the two measures he developed: The Vocational Preference Inventory and the Self Directed Search. His model has been adopted by the U.S. Department of Labor for categorizing jobs relative to interests.",
  'The six personality and work environment types described by Holland are usually referred to by their first letters, taken together – RIASEC: Realistic, Investigative, Artistic, Social, Enterprising and Conventional. The six dimensions of this RIASEC model are actually derived from evaluation of the following 12 factors. Recognizing your main interests should enable you to better understand your aspirations and professional potential.',
];

export const RIASEC_FOOTER_NOTE =
  "Holland’s Theory does not assume that a person is just one type or that there are only six types of people in the world, instead he assumed that any person could be described as having interests associated with each of the six types in a descending order of preference. This assumption allows the Holland codes to be used to describe 720 different personality patterns. As the theory is applied in interest inventories and job classifications, it is usually only the two or three most dominant codes that are used for vocational guidance.";

export const RIASEC_TYPES_DETAIL = [
  {
    name: 'REALISTIC',
    badge: 'The DOERS',
    color: '#1F3A68',
    traits: [
      'Likes to work with animals, tools; generally avoids social activities like teaching, healing.',
      'Has good skills in working with tools.',
      'Values practical things you can see, touch and use like plants, animals, tools and sees self as practical and realistic.',
    ],
    personality: ['Prefers to work with things', 'Present oriented', 'Structured patterns of thoughts', 'Mechanical', 'Athletic', 'Persistent'],
    workEnvironments: ['Technical / Mechanical', 'Production oriented', 'Hands-on tasks', 'Outdoors', 'Industrial'],
  },
  {
    name: 'INVESTIGATIVE',
    badge: 'The THINKERS',
    color: '#2B5B84',
    traits: [
      'Likes to study and solve math or science problems; generally avoids leading, selling or persuading people.',
      'Is good at understanding and solving science and math problems.',
      'Values science.',
      'Sees self as precise, scientific and Intellectual.',
    ],
    personality: ['Analytical', 'Mathematical', 'Scientific', 'Originality', 'Problem solver'],
    workEnvironments: ['Rewards high academic achievement.', 'Uses technical abilities to complete tasks.', 'Creative scrutiny of physical, biological or cultural theories.'],
  },
  {
    name: 'ARTISTIC',
    badge: 'The CREATORS',
    color: '#8B3A62',
    traits: [
      'Likes to do creative activities like art, drama, crafts, dance, music or creative writing; generally avoids highly ordered or repetitive activities.',
      'Has good artistic abilities — in creative writing, drama, crafts, music or art.',
      'Values the creative arts — like drama, music, art or the works of creative writers.',
      'Sees self as expressive, original and independent.',
    ],
    personality: ['Rely on feelings & imagination', 'Values aesthetic', 'Expressive', 'Intuitive'],
    workEnvironments: ['Unstructured', 'Allows non-conformity', 'Allows originality', 'Rewards creativity'],
  },
  {
    name: 'SOCIAL',
    badge: 'The HELPERS',
    color: '#2E7D4F',
    traits: [
      'Likes to do things to help people — like teaching, nursing or giving first aid, providing information; generally avoids using machines, tools or animals to achieve a goal.',
      'Values helping people and solving social problems.',
      'Sees self as helpful, friendly and trustworthy.',
      'Is good at teaching, counseling, nursing or giving information.',
    ],
    personality: ['Sensitive to needs of others', 'Helpful, caring', 'Enjoys public gatherings', 'Values educational & social issues'],
    workEnvironments: ['Cooperative', 'Interactive', 'Provides services to others', 'Rewards personal growth in others'],
  },
  {
    name: 'ENTERPRISING',
    badge: 'The DECISION MAKERS',
    color: '#B45309',
    traits: [
      'Likes to lead and persuade people and to sell things and ideas; generally avoids activities that require careful observation and scientific, analytical thinking.',
      'Values success in politics, leadership or business.',
      'Sees self as energetic, ambitious and sociable.',
    ],
    personality: ['Adventurous', 'Leadership', 'Persuasive', 'Value political & economic'],
    workEnvironments: ['Managerial roles in organizations', 'Business driven', 'Entrepreneurial', 'Rewards monetary gains & achievements'],
  },
  {
    name: 'CONVENTIONAL',
    badge: 'The ORGANIZERS',
    color: '#475569',
    traits: [
      'Likes to work with numbers, records or machines in a set, orderly way; generally avoids ambiguous, unstructured activities.',
      'Is good at working with written records and numbers in a systematic, orderly way.',
      'Values success in business.',
      'Sees self as orderly and good at following a set plan.',
    ],
    personality: ['Structured', 'Accurate', 'Detail-oriented', 'Loyal followers'],
    workEnvironments: ['Business-detail', 'Data generated', 'Traditional', 'Rewards conformity & dependability'],
  },
];

export const BRAIN_DOMINANCE_TEXT = {
  intro:
    'In 1981, Dr. Roger Sperry won the Nobel Prize for his research on the split-brain theory. The studies demonstrated that the left and right hemispheres are specialized in different tasks. Our left brain is responsible for our analytical & logical side while the right brain is responsible for our artistic & creative side.',
  leftBullets: [
    'Analytical brain',
    'Inclined towards self aware',
    'Logical thinking and connect things piece by piece',
    'Prefer Fine motor skills based activities',
    'Strong in Language & grammar',
    'Have a hidden love towards nature',
    'Good in expressing things and speak to the point',
    'Can Control Emotions & Feelings',
    'Like Solving crosswords, Puzzles, Word Formation',
    'Think Rationally',
    'Take decision practically sometimes called as insensitive',
    'Disciplined, organized and structured',
  ],
  rightBullets: [
    'Good interpersonal skills',
    'Artistic Mind',
    'Good sense of color and pattern selection',
    'Good in Gross Motor Skills',
    'Prefer Outdoor sports & Dance',
    'Throw the rules out of window',
    'Have divergent thinking',
    'Solve the problems by looking at the problem as a whole',
    'Full of creative ideas',
    'Want to bring new thoughts and process in existing systems',
    'Prefer to respond to demonstrated instruction',
    'More intuitive and work upon feelings',
  ],
  wholeBrainIntro:
    'To achieve the whole brain development you can train yourself by synchronizing rational thinking of left hemisphere and creative thinking of right hemisphere via cerebral beam (the link of left and right hemisphere). By training both brain hemispheres’ interoperability constantly to achieve more synergetic effect. As most of the great men in history have synchronized both hemispheres.',
  strategies: [
    '1. Ask for a summary of important points at the end of an open-ended or discussion-oriented class. List the significant points and the conclusions. After class, organize the information into a more meaningful format or structure.',
    '2. During discussion, jot down the various points or opinions expressed. After class, organize the information into more meaningful lists or in charts.',
    '3. When working with multiple sources of information, take notes from each source. Then use your organizational skills to integrate the information logically.',
    '4. Ask instructor and other students questions about connections, relationships, trends, or themes when the details seem detached from the whole or the big picture.',
  ],
};

export const BRAIN_LOBES_TEXT = {
  cnsIntro:
    "The nervous system is our body's decision and communication centre. The central nervous system (CNS) is made of the brain and the spinal cord and the peripheral nervous system (PNS) is made of nerves. Together they control every part of your daily life, from breathing and blinking to helping you memorize facts for a test. Nerves reach from your brain to your face, ears, eyes, nose and spinal cord... and from the spinal cord to the rest of your body. Sensory nerves gather information from the environment, send that info to the spinal cord, which then sends the message to the brain. The brain then makes sense of that message and fires off a response. Motor neurons deliver the instructions from the brain to the rest of your body.",
  cortexIntro:
    'Our brain is the most powerful organ, yet weighs only about three pounds and contains three main parts – Cerebrum (the largest part covering 76% of total brain volume), Cerebellum and brain stem. Neo Cortex is the major part of the Cerebral Cortex (a layered structure on the Cerebrum) that controls most of our complex mental activities such as sensory perception, language, spatial reasoning, generation of motor commands and conscious thought. It is divided in five lobes and each lobe has a specific range of functionalities. Here, each lobe is measured, left or right, on your TRC value. More the TRC value, more is the presence of neurons in that particular lobe indicating its learning capacity and activeness. In this picture comparative dominance of your brain lobes are indicated percent wise counted on their respective TRC value. The neo cortex is flexible and has almost infinite learning abilities and has also enabled human cultures to develop to the present evolutionary stage.',
  lobeFunctions: [
    {
      name: 'Prefrontal Lobe',
      color: '#4F772D',
      items: ['Behavior', 'Personality', 'Expression', 'Decision Making', 'Intuition', 'Interpersonal', 'Execution', 'Differentiating in conflicting thoughts', 'Determine good & bad', 'Future result of current activities'],
    },
    {
      name: 'Frontal Lobe',
      color: '#1D4ED8',
      items: ['Problem Solving', 'Complex Calculation', 'Reasoning', 'Logical Thinking', 'Analysis', 'Research', 'Playing with numbers', 'Scientific Thinking', 'Investigative Thinking', 'Spontaneity', 'Controlling Emotions', 'Controlling Anger'],
    },
    {
      name: 'Parietal Lobe',
      color: '#C2410C',
      items: ['Sensation', 'Touch Differentiation', 'Motor Skills', 'Word identification', 'Identifying an object', 'Drawing an object', 'Writing', 'Playing', 'Distinguish between Left & Right', 'Being aware of body-parts', 'Eye-hand co-ordination'],
    },
    {
      name: 'Temporal Lobe',
      color: '#0F766E',
      items: ['Musical Emotion', 'Verbalization', 'Language', 'Words', 'Speech', 'Identifying Tone', 'Sound', 'Spoken words', 'Attention', 'Short Memory', 'Long Memory', 'Aggression'],
    },
    {
      name: 'Occipital Lobe',
      color: '#6D28D9',
      items: ['Visualization', 'Identifying Color', 'Visual Memory', 'Idea Formation', 'Noticing Faces'],
    },
  ],
};

export const SPLIT_LOBES_META = {
  leftBrain: [
    {
      intelligence: 'Intrapersonal',
      lobeTitle: 'R1 Left Prefrontal',
      engineCodeRow: 126,
      enginePctRow: 127,
      desc: 'Rational Thinking, Planning, Co-Coordinating, Controlling, Executing, Behavior, Self Achievement',
    },
    {
      intelligence: 'Logical',
      lobeTitle: 'R2 Left Frontal Lobe',
      engineCodeRow: 128,
      enginePctRow: 129,
      desc: 'Reasoning, Computation Process, Analysis, Conceptual, Understanding, Numeric, Grammar and Linguistic',
    },
    {
      intelligence: 'Fine Motor Skills',
      lobeTitle: 'R3 Left Parietal Lobe',
      engineCodeRow: 130,
      enginePctRow: 131,
      desc: 'Fine Motor Skills, Finger Movements, Action Identification, Control of Hands and Gesture, Eye Hand Co-ordination',
    },
    {
      intelligence: 'Linguistic',
      lobeTitle: 'R4 Left Temporal Lobe',
      engineCodeRow: 132,
      enginePctRow: 133,
      desc: 'Language Ability, Language Understanding, Identification, Memory Ability, Audio',
    },
    {
      intelligence: 'Naturalistic',
      lobeTitle: 'R5 Left Occipital Lobe',
      engineCodeRow: 134,
      enginePctRow: 135,
      desc: 'Visual Identification, Reading, Interpretation, Observation',
    },
  ],
  rightBrain: [
    {
      intelligence: 'Interpersonal',
      lobeTitle: 'L1 Right Prefrontal',
      engineCodeRow: 116,
      enginePctRow: 117,
      desc: 'Leadership, Interpersonal, Creativity, Goal Visualization, Determination, Self Esteem, Intuition',
    },
    {
      intelligence: 'Imagination',
      lobeTitle: 'L2 Right Frontal Lobe',
      engineCodeRow: 118,
      enginePctRow: 119,
      desc: '3-D, Imagination, Idea Formation, Visualization, Visual and Spatial Ability',
    },
    {
      intelligence: 'Gross Motor Skills',
      lobeTitle: 'L3 Right Parietal Lobe',
      engineCodeRow: 120,
      enginePctRow: 121,
      desc: 'Gross Motor Skills, Body Movement, Sports, Dance, Swimming, Jogging, Outdoor Activities, Balancing Body',
    },
    {
      intelligence: 'Musical',
      lobeTitle: 'L4 Right Temporal Lobe',
      engineCodeRow: 122,
      enginePctRow: 123,
      desc: 'Music, Emotions, Feelings',
    },
    {
      intelligence: 'Visual',
      lobeTitle: 'L5 Right Occipital Lobe',
      engineCodeRow: 124,
      enginePctRow: 125,
      desc: 'Visualization, Visual Appreciation, Art',
    },
  ],
  notes: [
    "1. The above quantitative chart shows the TRC percentage of cells in cerebral cortex representing the comparative amount of neurons in brain. This comparison is within one's own self to find out the dominant inborn intelligence and it should not be compared with the findings of others.",
    '2. Median of the percentage is 12.5%. Below 7% needs extra focus. 7% to 10% needs attention.',
    '3. Arch type pattern fingerprint represent an open area with high plasticity of the particular potential. It indicates a potential value between 0 to infinite.',
  ],
};

export const TRC_PAGE_TEXT = {
  intro:
    "The Total Ridge Count (TRC) indicates the Inborn Potential of an individual. It doesn't directly represent a person's intelligence but it is an indication of individual learning capacity.",
  bands: [
    {
      row: 138,
      title: 'Adequate',
      range: '< 100',
      desc: 'This signifies an Average potential. One has an average learning capacity and may not be able to build proper concentration. Requires repetition and practice to get perfection in particular skills. Can not undertake complicated or multiple tasks.',
    },
    {
      row: 139,
      title: 'Normal',
      range: '101 - 140',
      desc: 'This signifies Good learning potential. One has good learning capacity and more concentration. Can learn several different academic subjects or skills. Can have good proficiency in varied areas of professional activity and challenging jobs.',
    },
    {
      row: 140,
      title: 'High',
      range: '141 - 180',
      desc: 'This signifies enhanced learning potential. One has high level of learning capacity. Above average in terms of learning capacity and concentration. Learn things with relatively high speed and demonstrate good learning curve.',
    },
    {
      row: 141,
      title: 'Excellent',
      range: '181 - 220+',
      desc: 'This signifies excellent learning potential, outstanding learning capacity and perfect concentration. Can be good at multi-tasking. Can have outright proficiency in varied areas of professional activity and complex jobs.',
    },
  ],
};

export const ATD_PAGE_TEXT = {
  intro:
    'The ATD angle is a Dermatoglyphics trait formed by drawing lines connecting the A-triradius (under index finger), the T-axial triradius (near the wrist) and the D-triradius (near the little finger) points on the palm. The angle indicates the speed of our brain and muscle co-ordination in conveying and transmitting information. It reflects how fast our brain responds to the information delivered to our brain through sight, touch, smell, taste and hearing. Lesser the degree of our ATD angle, the more is our learning sensitivity.',
  slowNote:
    'People with slightly slower response in learning are certainly not incapable or dull, it is just that they need some longer time to respond. One needs to be patient with them and constantly encourage them in their learning process to increase their confidence. For the children in the age group of 0-8 years old it is suggested to have some training on agility of the fingers or suppleness of the body to enhance physical flexibility.',
  olympicNote:
    "Since early 70's Soviet Union had been applying Dermatoglyphics and ATD angle in selecting athletes. In the countries like China, Australia, Japan, Malaysia, Taiwan etc. the selection/ rejection of the candidate depends upon the findings of Dermatoglyphics & ATD angle and if the findings are supporting then the coach and other authorities of the sports team focus and concentrate on training such students. This is one of the key reasons that China has won the maximum no. of Gold medals in Olympics since beginning.",
  bands: [
    {
      row: 145,
      degree: '< 35 Degree',
      title: 'VERY HIGH PERCEPTION',
      summary:
        'You are a born athlete. You will do very well in your favorite sport. Your eye movement and hand co-ordination is excellent. You have sharp observation skills & agile task performing abilities. You are smart and active in your personal learning & development. For really tough things, even a small clue can take you to the target. You are full of energy with excellent fine & gross motor skills. Your painstaking ability is far more than others, which creates "Never give up" attitude in you.',
      characteristics: [
        'Fast in putting thoughts & ideas into action.',
        'Good observational skills.',
        'Hyper-active.',
        'Always perform task efficiently.',
        'Good fine movement skills.',
        'Fast learner.',
      ],
      recommendations: [
        'When you come across any hindrances handle it with a relaxed mental state and take deep breaths.',
        'Training to reinforce EQ and teach them how to express their emotions at early age.',
      ],
    },
    {
      row: 146,
      degree: '35-40 Degree',
      title: 'HIGH PERCEPTION',
      summary:
        'This is within a range of smart people. You are good in your personal learning and can take sports as a hobby and can develop it. You are much better than so many other people in tasks performing ability, observation skills, eye-hand co-ordination etc. However taking sports as a career will be challenging for you but your physical movements are better than ordinary people & you are a health conscious person.',
      characteristics: [
        'Average sensory and flexible action.',
        'Have agile response and strong muscle co-ordination.',
        'Relatively fast in learning.',
        'Good comprehension of most things and can easily develop.',
        'You are able to fully demonstrate yourself with confidence and acumen.',
      ],
      recommendations: [
        'Make use of your stronger intelligence with in depth studies to cultivate professional skills.',
        'Training to reinforce EQ and teach them how to express their emotions at early age.',
      ],
    },
    {
      row: 147,
      degree: '40-45 Degrees',
      title: 'QUICK PERCEPTION',
      summary:
        "This is within a range of normal people. Majority of the people fall in this category. You are normal in your personal learning, generally not passionate for sports, playing. If you don't pay attention to your health and weight then chances are that you may put weight over a period of time, specially after the age of 45. You will perform above the crowd in your task performing ability, observation skills and learning but hard work is required to excel.",
      characteristics: [
        'Normal learning speed & Response.',
        'Step by step learner.',
        'Average pace in carrying out the thoughts & ideas.',
        'Not very sensitive.',
        'Can be negligent, casual and slow in handling matters.',
      ],
      recommendations: [
        'Extra time should be given for practice.',
        'Suitable for more strenuous physical exercise, e.g., swimming, running, taekwondo, judo etc.',
        'While learning, it is imperative to construct your own learning objectives or goals, thus arouse higher interest and desire to learn, by using your stronger intelligence to drive and support the development of your weaker intelligence.',
      ],
    },
    {
      row: 148,
      degree: '>45 Degree',
      title: 'SLOW PERCEPTION',
      summary:
        'This is below average in performance. The people with ATD in this range need step by step learning methods. They take their own time to perform tasks or observe things. We need to repeat things while teaching them. They find it difficult to understand multiple instructions at a time and they avoid fast speech or instructions. Sport is not meant for them, they generally dislike exercise, morning-walk or yoga.',
      characteristics: [
        'Slightly slow in carrying out the thoughts.',
        'Has a slower response to learning, receiving and adopting new things, compared to the categories above.',
        'Slow in action does not mean slow learner but lower responsiveness.',
        'Need a longer thinking process and are slightly weaker in terms of movement skills.',
      ],
      recommendations: [
        'It does not gauge the extent of intelligence, just need more time to think and react.',
        'Can be alleviated with meticulous guidance throughout your learning process.',
      ],
    },
  ],
};

export const ACQUIRING_CARDS = [
  {
    pageGroup: 1,
    engineRow: 151,
    patternType: 'whorl' as const,
    title: 'WHORL TYPE',
    subtitle: 'COGNITIVE LEARNER',
    characteristics: [
      'They like Self-discovery in the pursuit of knowledge.',
      'Will take own initiative to seek knowledge and find answer.',
      'Somewhat self-centered.',
      'Strong believer in own beliefs and knowledge.',
      'Self motivated in own achievements.',
      'Demand space and respect in communication and do not spoon feed the answer.',
      'High ego and very proud of oneself.',
    ],
    guidingMethods: [
      'Avoid excessive demand on learning quick.',
      'Need to allow them to self-discover own mistakes and motivate with a reason to learn.',
      'Do not spoon feed the answer.',
      'Give them more space and respect in communication and decision making.',
      'Discourage harsh punishment, encourage learning from own experience.',
    ],
  },
  {
    pageGroup: 1,
    engineRow: 152,
    patternType: 'ulnar' as const,
    title: 'ULNAR LOOP',
    subtitle: 'AFFECTIVE LEARNER',
    characteristics: [
      'Easily influenced by environment, learn by example.',
      'Learn by imitation, with high degree of acceptance in learning.',
      'Sociable, easy going, avoid conflicts.',
      'Tend to listen to other people’s opinion.',
      'Quiet achiever but thrive on encouragement.',
    ],
    guidingMethods: [
      'Organized and planned with guided examples.',
      'Give regular encouragement to instill feel-good factor in learning and improve motivation.',
      'Environments play important roles for you.',
    ],
  },
  {
    pageGroup: 1,
    engineRow: 153,
    patternType: 'radial' as const,
    title: 'RADIAL LOOP',
    subtitle: 'CRITICAL LEARNER',
    characteristics: [
      'Creative, love challenges, think out of the box, rebellious.',
      'Search for differences, unique personality style.',
      'Tend to do things without concern for others, independent-minded.',
      'Thrive on setting new standards and challenges.',
    ],
    guidingMethods: [
      'Coached by reverse reasoning and using reverse Psychology.',
      'Use stages and points accumulation to achieve.',
      'Motivated by challenges. Use self-planning and self-management.',
    ],
  },
  {
    pageGroup: 2,
    engineRow: 154,
    patternType: 'arch' as const,
    title: 'ARCH TYPE',
    subtitle: 'REFLECTIVE LEARNER',
    characteristics: [
      'Open-minded, able to absorb a lot but not necessarily understands it right away.',
      'A reflective learner learns like a sponge.',
      'Learns better when there’s someone to lead, teach and remind.',
    ],
    guidingMethods: [
      'Clear reward and punishment method to drive improvement and to meet objectives.',
      'Motivated by philosophical ideas and objectives.',
      'Needs to plan and reflect on daily activities.',
      'Best if given 1-to-1 focus.',
    ],
  },
  {
    pageGroup: 2,
    engineRow: 155,
    patternType: 'composite' as const,
    title: 'COMPOSITE WHORL',
    subtitle: 'INTEGRATED LEARNER',
    characteristics: [
      'Compound learning style with good analytical skills and integration of resources.',
      'A wide range of interest on any new things, showing a high degree of learning interest and acceptance.',
      'Once the target is set, will strive to achieve; autonomous and independent.',
      'But sometimes lack of concentration and sustained power.',
    ],
    guidingMethods: [
      'Parents should participate in setting correct goals and good values and inspire.',
      'Compound learning method: if inculcated with diversified knowledge, analytical thinking will be relatively increased.',
      'Parents can prepare all aspects of knowledge for their children.',
      'Can increase the concentration and consistency by meditation.',
    ],
  },
];

export const VAK_TEXT = {
  intro1:
    "Learning styles are various approaches or ways of learning. They involve an individual's natural or habitual pattern of acquiring and processing information best suitable in learning situations. One of the most common and widely used categorization of the various types of learning is Neil Fleming's VAK model that uses three main sensory receivers: Visual, Auditory and Kinesthetic (movement) to determine the dominant learning style of a person. Learners use all three modalities to receive and learn new information and experiences. However, according to the VAK or modality theory, one or two of these receiving styles is normally dominant.",
  intro2:
    'The theory is composed of a combination of perception and memory. The most dominant inborn style may not always be the same for all tasks. The learner may prefer one style of learning for one task, and a combination of others for a different task. So, it is more of a preference than a style.',
  modalities: [
    {
      key: 'visual' as const,
      title: 'Visual',
      color: '#D97706',
      engineRow: 158,
      description:
        'Prefer to use graphics stimulation, graphs, flow-charts, reading and observation to learn. Attentive, likes to observe and have excellent grasp of direction and space. Encouraged to record all observations and to visualize the images/scenes while reading. Visual Learners learn best by seeing. They like to read silently and prefer studying alone and quietly. They have to think a while before understanding lecture. They can remember faces but forget names. They enjoy watching TV, movies etc. and notice visual effects specially.',
      bestTest: 'Diagramming, Reading Maps, Essays (Studied using an Outline), Showing a process note etc.',
      worstTest: 'Listening and Responding Answers without giving a chance to Read.',
      studyTips: [
        'Use Imagination power to remember facts and lines.',
        'Provide written instructions and ask them to read carefully.',
        'Avoid Group discussions, they prefer one to one study.',
        'Watching audio-visual for study purpose.',
        'Make outline of everything you study.',
        "Copy what's Written on the board.",
        'Convert the linear text to diagram and then study.',
        'Make Web notes rather than linear notes.',
      ],
    },
    {
      key: 'auditory' as const,
      title: 'Auditory',
      color: '#0284C7',
      engineRow: 159,
      description:
        "Auditory learners learn best by listening. They read slowly and prefer to use listening to learn. They have strong auditory capability and like to read out loud. Encouraged to use listening and repetition of content. They enjoy music and notice sound effects in movies. They are good at grammar and foreign language. They follow spoken directions well. They are not afraid to speak in class. They are good at explaining things. They can remember names easily. They can't keep quiet for a long period.",
      bestTest: 'Auditory learners are good at writing responses to lectures they have heard. They are also good at Oral.',
      worstTest: 'Reading Passage and writing answers about them in a timed test.',
      studyTips: [
        'Use Word Association to remember facts and lines.',
        'Provide Oral along with written instructions.',
        'Watching audio visual which compliment the written test.',
        'They take longer time to read the passage so give them sufficient time to read. Repeat facts with eyes closed.',
        'If possible, record the study material, and listen to it frequently. Include whole group discussions.',
        'Allow them to listen the music while studying, specially mathematics or science.',
      ],
    },
    {
      key: 'kinesthetic' as const,
      title: 'Kinesthetic',
      color: '#15803D',
      engineRow: 160,
      description:
        'Kinesthetic learners learn best by doing. They respond while practically doing things rather than listening/ reading. They like to read along with walking or moving. They like adventure books or movies and notice specially action and body moves. They enjoy dancing while listening to music. They are generally not good at spelling. They are generally good at sports/ outdoor activities. They are active and can’t sit still for long. They tap a pencil/ foot while studying. They like physics, chemistry, biology lab or a mechanical workshop.',
      bestTest: 'Short Definitions, Fill-ins, Multiple Choice or participate in practical exam rather than written or viva.',
      worstTest: 'Long Tests, ESSAYS, WRITTEN TEST, WRITTEN DESCRIPTION ETC.',
      studyTips: [
        'Use Practical/doing approach and role plays to teach them.',
        'Teach them through different activities.',
        'Teach them in short blocks rather than in a stretched session.',
        'Allow them to walk while studying.',
        'Ask them to hold the book in their hands while reading.',
        'Use flash cards to memorize.',
        'Illustrate ideas by drawing maps, diagram, Graphs.',
        'Let them sit at a place where they can easily get up and move.',
      ],
    },
  ],
};

export const QUOTIENTS_PAGE_TEXT = {
  intro:
    "Today it's time to look beyond IQ (Intelligent Quotient) and move on using a more comprehensive set of tests that can measure one's innate ability and intelligence. To have a proper understanding of one's ability, the various quotient levels mentioned below need to be considered rather than just focusing on a single, unified score of IQ.",
  items: [
    {
      key: 'iq' as const,
      title: 'Intelligence Quotient',
      engineRow: 163,
      color: '#1D4ED8',
      desc: "Intelligence Quotient, (abbreviated as IQ) is a level of human intelligence; it may be manifested in a person's mastery of knowledge, powers of observation, memory, thinking ability, imagination, creativity and problem solving ability. A person's IQ is indeed not fixed, it grows through learning and training. To succeed one must continue to learn and develop IQ.",
    },
    {
      key: 'eq' as const,
      title: 'Emotional Quotient',
      engineRow: 164,
      color: '#15803D',
      desc: 'Emotional Quotient, (abbreviated as EQ) is the ability to manage one\'s emotions and interpersonal capabilities. Today, people are faced with fast-paced life, high work load and complexity of human relationships. Without high EQ it is difficult to obtain success. People with high EQ have a good network of contacts and always get endorsement and support from large number of people. Good Interpersonal relations are always important resources, good interpersonal skills can often increase the chances of success.',
    },
    {
      key: 'aq' as const,
      title: 'Adversity Quotient',
      engineRow: 165,
      color: '#B45309',
      desc: 'Adversity Quotient, (abbreviated as AQ) refers to the ability to face the pressure of adversity. It is about how you respond to life especially the tough stuff. It is a gauge or measure of how you respond and deal with everything, from everyday hassles to the big adversities life can spring on you. For people with high AQ - Suffering is the best education in life.',
    },
    {
      key: 'cq' as const,
      title: 'Creativity Quotient',
      engineRow: 166,
      color: '#7C3AED',
      desc: 'Creativity Quotient, (abbreviated as CQ) is the creation of IQ. It is the thinking used to generate new ideas and concepts. Psychology says that everyone has the potential to create, that there is innovative, creative ability and talent hidden in every human heart waiting to be discovered and it can be developed. It just needs to be understood and awakened, so you can make your life full of confidence and pleasure.',
    },
  ],
};

export const MI_OVERVIEW_TEXT = {
  intro1:
    'Intelligence refers to a bio-psychological potential of our human brain that processes different kinds of information in specific ways as performed by neural networks of our brain. Dr. Howard Gardner, a renowned scientist, psychologist & educationist, is the Hobbs Professor of Cognition and Education at the Harvard Graduate School of Education and Senior Director of Harvard Project Zero, proposed the "Theory of Multiple Intelligences" in his famous book “Frames of Mind” in 1983.',
  intro2:
    'According to this theory there are 8 multiple intelligences which are common to all of us, but the degree and level of these intelligences vary from individual to individual due to individual genetic predispositions, learning environment, the level of support and motivation within an eco-system and so on. Through Multiple Intelligence Test we try to answer “How am I smart” rather than “How smart I am”.',
  archNote:
    'Arch Pattern will not reflect on %age as it has ultra plasticity potential. Therefore, the average will show lower if you have arch type.',
  worldNote:
    'The theory of Multiple Intelligence along with Dermatoglyphics is widely accepted throughout the globe especially in America, Canada, Europe and eastern countries like China, Malaysia, Indonesia, Singapore, Taiwan, India etc.',
  barNote:
    'The longest bar shows the most dominant area of intelligence. For bars with same length, both areas of intelligence will be accorded the same rank. The bars which are smaller than the median value of the strongest bar are the areas which need effort for improvement. The top four ranked bars are considered dominant areas of intelligence and get the priority in making the most suitable career choice.',
  statusRows: [
    { pct: '>13%', status: 'High Dominant', color: '#16A34A' },
    { pct: '<13%-11%', status: 'Dominant', color: '#EA580C' },
    { pct: '<11%-9%', status: 'Average Dominant', color: '#2563EB' },
    { pct: '<9%', status: 'Less Dominant', color: '#DC2626' },
  ],
};

export interface MiDetailSpec {
  pageNumber: number;
  title: string;
  subtitle: string;
  key: string;
  color: string;
  rankRow: number;
  pctRow: number;
  subBars: Array<{ num: number; row: number; legend: string }>;
  intro: string;
  traits: string[];
  careers: string;
  personalities: string;
  remedies: string;
}

export const MI_DETAIL_PAGES: MiDetailSpec[] = [
  {
    pageNumber: 26,
    key: 'linguistic',
    title: 'LINGUISTIC INTELLIGENCE',
    subtitle: 'Ability to Learn & Use Correct Words',
    color: '#0D9488',
    rankRow: 179,
    pctRow: 180,
    subBars: [
      { num: 1, row: 181, legend: '1. Non Verbal Communication' },
      { num: 2, row: 182, legend: '2. Verbal Memory, Language Communication' },
      { num: 3, row: 183, legend: '3. Visual Aspects of Writing' },
    ],
    intro:
      'Verbal-linguistic intelligence has to do with words, spoken or written. People with verbal-linguistic intelligence display a facility with words and languages. They are typically good at reading, writing, telling stories and memorizing words and dates. They tend to learn best by reading, taking notes and listening to lectures, via discussions and debates; they are also frequently skilled at explaining, teaching and oration or persuasive speaking. Those with verbal-linguistic intelligence learn foreign languages very easily as they have high verbal memory and recall and an ability to understand and manipulate syntax and structure. Linguistic intelligence is highly valued and rewarded in schools.',
    traits: [
      'Sensitive to the meaning, order and sound of words.',
      'Uses varied language.',
      'Likes to explain, convince and persuade through words.',
      'Enjoys and excels at word games.',
      'Enjoys listening to, telling and reading stories.',
      'Has good memory recall for names and dates.',
    ],
    careers:
      'Writers (Authors, advertising, script, speech writers), Lawyers, Journalists, Speakers, Trainers, Copy-writers, Teachers, Poets, Editors, Linguists, Translators, Secretaries, Speech Pathologists, PR consultants, TV and Radio presenters, Voice-over Artistes, Proof Readers, Stand up Comedians, Professional Debaters, Archivists, Commentators.',
    personalities:
      'Shakespeare, Rabindranath Tagore, Robert Frost, Anthony Robbins, William Wordsworth, JK Rowling, Dr. Mamoni Raisom Goswami',
    remedies:
      'Play word games (e.g. anagrams, scrabble, crosswords) • Attend a writer\'s conference or a class or workshop on writing through a local college • Language exchange with a foreigner via internet video conferencing • Attend book signing or other events featuring accomplished writers • Record yourself speaking on a tape recorder and listen to the playback • Go regularly to libraries and/or bookstores • Subscribe to high-quality reading materials (e.g. Reader\'s Digest, TIME magazine) and/or to a literary magazine and read them regularly • Listen to recordings and speeches of famous orators, poets, storytellers, and other speakers • Keep a diary or write 250 words a day about anything on your mind • Pay attention to the different verbal styles of the various people you meet during an average day • Have a regular storytelling time with family or friends • Join a Book Club • Join a Speaker’s Club (e.g. Toastmasters International) or prepare an informal ten minute talk for a business or community event.',
  },
  {
    pageNumber: 27,
    key: 'logical',
    title: 'LOGICAL AND MATHEMATICAL INTELLIGENCE',
    subtitle: 'Ability to Understand Numbers and Applying Logic',
    color: '#2563EB',
    rankRow: 186,
    pctRow: 187,
    subBars: [
      { num: 1, row: 188, legend: '1. Problem Solving, Abstract Thinking' },
      { num: 2, row: 189, legend: '2. Numerical Skills' },
      { num: 3, row: 190, legend: '3. Complex Visual Spatial Problems' },
    ],
    intro:
      'This area has to do with logical, abstract, inductive and deductive reasoning, and numbers, while it is often assumed that those with this intelligence naturally excel in mathematics, chess, computer programming and other logical or numerical activities. In Western culture this capacity is often harnessed in reasoning, abstract pattern recognition and scientific investigations. Like Linguistic intelligence, logical-mathematical intelligence is emphasized in schools.',
    traits: [
      'Ability to handle long chains of reasoning.',
      'Likes reasons for doing things.',
      'Quick to learn equivalencies.',
      'Asks "why" and "how" questions.',
      'Likes to predict, analyze, and theorize.',
      'Enjoys board games and games with rules.',
    ],
    careers:
      'Doctor, Engineer, Scientist, Mathematician, Accountant, Statistician, Judge, Actuary, Software engineer, Economist, Computer Science Engineer, Computer Programmer, Computer technicians, Maths Teacher, Underwriters, Bankers, Data Analysts, Stock Brokers, Auditors, Purchasing Managers, Professional debaters, Attorneys, Arbitrators, Medical professionals, Logicians',
    personalities:
      'Albert Einstein, Isaac Newton, Stephen Hawking, Thomas Edison, Warren Buffet, Ramanujam, Bill Gates',
    remedies:
      'Play logical-mathematical games (Go, Clue, Dominoes etc.) with friends or family • Work on puzzles and brain teasers (e.g., Sudoku, Mensa Test) • Keep a calculator handy for figuring out math problems you confront in daily life • Learn a computer language such as LOGO, BASIC, Visual Basic, C++ and JAVA • Take a course in basic science or math at local college or buy a self-study guide • Buy a chemistry set or other science kit and carry out experiments • Practice calculating simple math problems in your head • Read the business section of your daily newspaper and look up unfamiliar economic concepts • Read about famous math and science discoveries • Join MENSA, the International high-IQ society • Visit a science museum, planetarium, aquarium, or science centre • Learn to use Heuristics in solving problems • Have family discussions about math or science concepts in the news.',
  },
  {
    pageNumber: 28,
    key: 'visual',
    title: 'VISUAL / SPATIAL INTELLIGENCE',
    subtitle: 'Ability to Understand by Seeing and Imagining',
    color: '#D97706',
    rankRow: 193,
    pctRow: 194,
    subBars: [
      { num: 1, row: 195, legend: '1. 3D Space Processing' },
      { num: 2, row: 196, legend: '2. Visual Processing, Spatial Relations' },
    ],
    intro:
      'This area has to do with vision and spatial judgment. People with strong visual-spatial intelligence are typically very good at visualizing and mentally manipulating objects. They have a strong visual memory and are often artistically inclined. This is the ability to deal with space and distance having a very good sense of direction and hand-eye co-ordination, although this is normally seen as a characteristic of bodily kinesthetic intelligence.',
    traits: [
      'Ability to create complex mental images.',
      'Enjoys designing and decorating.',
      'Ability to find their way mentally and physically around environment.',
      'Ability to use "mind maps".',
      'Organizes space, objects and areas.',
      'Ability to see the physical world accurately and translate it into new forms.',
    ],
    careers:
      'Tour Guide, Interior Decorators, Urban Planning, Airline Pilots, Captain, Architect, Photographer, Painter, Animator, Homepage Designer, Cartoonist, Illustrator, Interior Designers, Graphic Design Artists, Surgeons, Landscapers, Chefs (with their food presentations), Embroiderers, Theatre set Designers, Cinematographers.',
    personalities: 'Pablo Picasso, Lloyd Wright, Manish Malhotra',
    remedies:
      'Work on jigsaw puzzles, mazes, or other visual puzzles • Purchase a graphics software program and create designs, drawings, and images on the computer • Learn photography and use a camera to record visual impressions • Purchase a camcorder and create video presentations • Watch films and television shows with attention to lighting, camera movement, and color • Create a picture library of favorite images from magazines • Study Geometry • Redecorate the interior of your house or landscape the exterior • Take a class in drawing, sculpting, painting, photography or videography • Make three-dimensional models of ideas for projects • Learn how to use and interpret flowcharts, decision trees, and diagrams • Study how common machines and objects work using a visual dictionary.',
  },
  {
    pageNumber: 29,
    key: 'musical',
    title: 'MUSICAL INTELLIGENCE',
    subtitle: 'Ability to Understand Tone, Sound & Pitch',
    color: '#7C3AED',
    rankRow: 199,
    pctRow: 200,
    subBars: [
      { num: 1, row: 201, legend: '1. Voice Tone, Pitch Modulation' },
      { num: 2, row: 202, legend: '2. Process Recognition, Perception of Auditory Stimuli' },
    ],
    intro:
      'This area has to do with rhythm, music, and hearing. Those who have a high level of musical rhythmic intelligence display greater sensitivity to sounds, rhythms, tones, and music; they normally have good pitch and are able to sing, play musical instruments and compose music. Since there is a strong aural component to this intelligence, those who are strongest in it may learn best via lecture. In addition, they will often use songs or rhythms to learn and memorize and may work best with music playing.',
    traits: [
      'Ability to perceive pitch, tone and rhythmic pattern.',
      'Well developed auditory sense and discrimination.',
      'Remembers songs easily.',
      'Ability to sing or play instruments.',
      'Sensitive and drawn to sounds.',
      'Constantly humming, tapping and singing.',
    ],
    careers:
      "Symphony Orchestra Conductor, Musicians, Singers, Composers, DJ's, Music Producers, Piano Tuners, Music Therapist, Acoustic Engineers, Entertainers, Motion Picture Soundtrack Creators, Music Studio Directors and Recorders, Advertising Professionals, Party planners, Musical Instrument Dealer, Music Teacher & Music Copyists.",
    personalities:
      'Michael Jackson, Mozart, Miles Davis, Lata Mangeshkar, Kishore Kumar, A.R. Rahman, Dr. Bhupen Hazarika, Zubin Garg',
    remedies:
      'Play "Name That Tune" or other musical games • Go to concerts or musicals • Develop a collection of favorite musical recordings and listen regularly • Take formal music lessons in a specific instrument; use rhymes and songs to express feelings • Encourage listening to music with distinct rhythmic beats • Work with a music therapist • Spend one hour a week listening to an unfamiliar style of music (jazz, classical, folk, world genres) • Read music criticism and watch music shows carefully • Buy an electronic keyboard and learn simple melodies and chords • Play percussion instruments in rhythm to background music • Explore computer music composition software.',
  },
  {
    pageNumber: 30,
    key: 'intrapersonal',
    title: 'INTRAPERSONAL INTELLIGENCE',
    subtitle: 'Ability to Understand Yourself',
    color: '#1E3A8A',
    rankRow: 205,
    pctRow: 206,
    subBars: [
      { num: 1, row: 207, legend: '1. Initiative, Planning, Judgment, Reasoning' },
      { num: 2, row: 208, legend: '2. Motivation Behavior, Emotional Behaviour' },
    ],
    intro:
      'This area has to do with introspective and self-reflective capacities. Those who are strongest in this intelligence are typically reflective and prefer to think deeply; they are usually highly self-aware and enjoy a natural ability to assess one’s own strengths, weaknesses, talents and interests and understand their own emotions, goals, intuitions and motivations very well to create and express a personal view. They often have an affinity for thought-based pursuits such as philosophy. They learn best when allowed to concentrate on the subject themselves. There is often a high level of perfectionism associated with this intelligence.',
    traits: [
      'Self reflection and mindfulness.',
      'Often is a daydreamer.',
      'Excellent self planners and good at goal setting.',
      'Enjoys solitude and likes to think alone.',
      'Good understanding of strengths and weaknesses.',
    ],
    careers:
      'Psychologist, Psychology professor, Therapists, Counsellor, Entrepreneur, Novelist, Human Potential Researchers, Philosophers, Religious Leaders, Social Workers, Meditation Guides, Organization Leaders (President and CEO), Self-help Advisors & Trainers, Cognitive Pattern Researchers and Mental Health Professionals.',
    personalities:
      'Sigmund Freud, Dalai Lama, Steve Jobs, Plato, Aristotle, Anne Frank, Walt Whitman, JRD Tata',
    remedies:
      'Listen to motivational audio/video or read self-help books • Write your autobiography • Establish a quiet place in your home for introspection • Teach yourself a new skill, language, or body of knowledge independently • Develop a unique interest or hobby • Set short and long term goals and follow through • Keep a daily self-esteem and mindfulness journal • Attend seminars focused on personal growth and psychology • Engage regularly in quiet reflection or meditation • Do something purposefully fulfilling for yourself daily.',
  },
  {
    pageNumber: 31,
    key: 'interpersonal',
    title: 'INTER-PERSONAL INTELLIGENCE',
    subtitle: 'Ability To Understand Others',
    color: '#DC2626',
    rankRow: 211,
    pctRow: 212,
    subBars: [
      { num: 1, row: 213, legend: '1. Social Behaviour, Language Comprehension' },
      { num: 2, row: 214, legend: '2. Memory Formation, Motivation, Emotions' },
    ],
    intro:
      'This area has to do with interaction with others. People in this category are usually extroverts and are characterized by their sensitivity to other moods, feelings, temperaments and motivations and their ability to inspire and co-operate in order to work as part of a group toward a common goal. They communicate effectively and empathize easily with others and may be either leaders or followers; they typically learn best by working with others and often enjoy discussion and debate.',
    traits: [
      'Demonstrate empathy towards others.',
      'Are admired by peers, display skills of leadership.',
      'Work co-operatively with others.',
      'Are sensitive to the feelings of others.',
      'Act as a mediator or counsellor to others.',
      'Are good at understanding people.',
      'Are good at expressing themselves.',
    ],
    careers:
      'Teachers, Administrators, Arbitrators, Anthropologists, Organization Leaders (Presidents and CEOs), Sociologists, Talk Show Hosts, Politicians, Public Relations or Customer Service Personnel, Salespersons, Travel Agents, Consultants, and Social Affairs Directors.',
    personalities:
      'Mahatma Gandhi, Mother Teresa, Princess Diana, Martin Luther King, Oprah Winfrey, Barack Obama',
    remedies:
      'Maintain a contact list of contacts, friends, and relatives and stay in touch • Meet one new person each week and create opportunities to interact • Discuss characters and motivations in movies or books • Practice viewing situations from different angles • Join a volunteer or service-oriented group (Rotary, Lions Club, NGO) or study group • Take a leadership role in a community or workplace group • Take a course in interpersonal communication skills • Collaborate with others on projects of mutual interest • Hold regular family discussions • Play cooperative team games with family and friends • Strike up thoughtful conversations in community settings.',
  },
  {
    pageNumber: 32,
    key: 'kinesthetic',
    title: 'BODILY - KINESTHETIC INTELLIGENCE',
    subtitle: 'Ability to play with your own body',
    color: '#15803D',
    rankRow: 217,
    pctRow: 218,
    subBars: [
      { num: 1, row: 219, legend: '1. Fine motor movements, Spatial Orientation' },
      { num: 2, row: 220, legend: '2. Sensory Integration' },
    ],
    intro:
      'This area has to do with movement and doing; the capacity to use our whole body or parts of our body (our hands, fingers and arms). In this category, people are generally adept at physical activities such as sports or dance and often prefer activities which utilize movement; they may enjoy acting or performing and in general they are good at building and making things; they often learn best by physically doing something rather than reading or hearing about it. Those with strong bodily-kinesthetic intelligence use what might be termed muscle intelligence.',
    traits: [
      'A fine-tuned ability to use the body and handle objects (fine and gross motor).',
      'Ability to express emotions through bodily movement.',
      'Constant movement — likes to get up and move around.',
      'Experiences a strong mind/body connection.',
      'Expands awareness through the body.',
    ],
    careers:
      'Actors, Yoga Instructor, Dancer, Athlete, Sculptor, Exercise Instructors, Chefs, Physical Therapists, Chiropractor, Mechanic, Technician, Demonstrators, Divers, Sports-people, Fire-fighters, Performance Artistes, Osteopaths, Craftspeople, Acupuncturists, Adventurers, Models, Choreographers, Inventors, Sports Coaches, Military Personnel.',
    personalities:
      'David Beckham, Michael Jordan, Tiger Woods, Lee Chong Wei, Milkha Singh, Sachin Tendulkar, Amitabh Bachchan',
    remedies:
      'Join work-related or sports activities • Take lessons in swimming, skiing, golf, tennis, or gymnastics • Learn a martial art like aikido, judo or karate • Exercise regularly and note ideas that occur during movement • Learn a hands-on craft such as woodworking, weaving, carving, or pottery • Practice yoga or physical relaxation and awareness • Play reflex-oriented skill games • Take formal dance lessons • Assemble objects of varied textures • Pursue a "hands-on" hobby such as gardening, cooking, or model building.',
  },
  {
    pageNumber: 33,
    key: 'naturalistic',
    title: 'NATURALISTIC INTELLIGENCE',
    subtitle: 'Ability to understand Nature and using Touch, Taste & Smell',
    color: '#65A30D',
    rankRow: 223,
    pctRow: 224,
    subBars: [],
    intro:
      'This Intelligence involves understanding of the natural world of plants and animals, noticing their characteristics and categorizing them. It generally involves keen observation of environment and surroundings and the ability to classify other things as well. It may be exercised by exploring nature, making collections of objects, studying them and grouping them. They have sensory skills — sight, sound, smell, taste and touch — and make keen observations about natural changes, interconnections and patterns.',
    traits: [
      'Have a profound love for the outdoors, animals, plants and almost any natural object.',
      'Fascinated by and noticeably affected by such things as the weather, changing leaves in fall, the sound of wind, warm sun or an insect in the room.',
      'Likely nature collectors, adding rocks, leaves, seashells, seeds to collections, with deep affinity for pets and wildlife.',
      'Tend to have an affinity with and respect for all living beings.',
    ],
    careers:
      'Veterinary Animal Scholar, Archaeologist, Botanist, Chef, Courtyard Designer, Weather Researcher, Documentary Producer, Environment Researcher, Animal Protection Activist, Forest Rangers, Nature Guides, Landscape Designers, Animal Trainers, Zoo Keepers, Horticulturists, Florists, Biological Scientists, Bird Researchers, Meteorologists and Conservationists.',
    personalities:
      'Charles Darwin, Jane Goodall, E.O. Wilson, Jamie Oliver, David Suzuki, Medha Patkar, Sanjeev Kapoor',
    remedies:
      'Explore natural life in your surroundings (insects, birds, plants) • Watch nature documentaries (National Geographic, Discovery, Animal Planet) • Participate in conservation or environmental stewardship activities • Visit botanical gardens, natural history museums, or wildlife parks regularly • Study a specific species of plant or animal in depth • Take up gardening or landscaping • Subscribe to a nature magazine • Keep binoculars and a field guide handy for outdoor walks.',
  },
];

export const MCKENZIE_TEXT = {
  intro:
    'Walter McKenzie (Multiple Intelligence Survey: 1999 - 2013) breaks down the eight intelligences suggested by Dr. Howard Gardner and categorises them into three domains that serve as an organiser for understanding the fluid relationship of the intelligences and how the intelligences work in combination with one another.',
  analytical:
    'The Analytical domain consists of the logical, musical and naturalist intelligence. These are the intelligences that promote the processes of analysing the knowledge that is presented to the learner.',
  interactive:
    'The Interactive domain consists of the verbal, interpersonal and kinesthetic intelligence. These are the intelligences that learners typically employ to express themselves and explore their environment.',
  introspective:
    'The Introspective domain consists of the intrapersonal and visual intelligences. These are the intelligences that have a distinctly affective component to them and promote learning through own experiences and beliefs.',
};

export interface CareerMatrixDomainSpec {
  domain: string;
  intelligenceRows: Array<{ label: string; pctRow: number }>;
  leftCareerRows: number[];
  rightCareerRows: number[];
}

export const CAREER_GUIDE_PAGE38_DOMAINS: CareerMatrixDomainSpec[] = [
  {
    domain: 'MEDICAL',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Naturalist', pctRow: 224 },
    ],
    leftCareerRows: [319, 320, 321, 322],
    rightCareerRows: [354, 355, 356, 357],
  },
  {
    domain: 'ENGINEERING',
    intelligenceRows: [
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Kinesthetic', pctRow: 218 },
      { label: 'Logical', pctRow: 187 },
      { label: 'Naturalist', pctRow: 224 },
      { label: 'Visual/Spatial', pctRow: 194 },
    ],
    leftCareerRows: [323, 324, 325, 326],
    rightCareerRows: [358, 359, 360, 361],
  },
  {
    domain: 'MUSIC',
    intelligenceRows: [
      { label: 'Kinesthetic', pctRow: 218 },
      { label: 'Musical', pctRow: 200 },
      { label: 'Fine Motor', pctRow: 219 },
      { label: 'Gross Motor', pctRow: 220 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [327, 328, 329, 330, 331],
    rightCareerRows: [362, 363, 364, 365, 366],
  },
  {
    domain: 'LIFE SCIENCE',
    intelligenceRows: [
      { label: 'Naturalist', pctRow: 224 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Interpersonal', pctRow: 212 },
    ],
    leftCareerRows: [332, 333, 334],
    rightCareerRows: [367, 368, 369],
  },
  {
    domain: 'DESIGNING',
    intelligenceRows: [
      { label: 'Imagination', pctRow: 119 },
      { label: 'Visual/Spatial', pctRow: 194 },
      { label: 'Fine Motor', pctRow: 219 },
    ],
    leftCareerRows: [335, 336, 337, 338],
    rightCareerRows: [370, 371, 372, 373],
  },
  {
    domain: 'WEATHER & ENVIRONMENTAL SCIENCE',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Naturalist', pctRow: 224 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [339, 340, 341, 342],
    rightCareerRows: [374, 375, 376, 377],
  },
  {
    domain: 'BANKING & FINANCE',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Linguistic', pctRow: 180 },
    ],
    leftCareerRows: [343, 344, 345, 346],
    rightCareerRows: [378, 379, 380, 381],
  },
  {
    domain: 'MASS & MEDIA COMMUNICATION',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [347, 348, 349, 350],
    rightCareerRows: [382, 383, 384, 385],
  },
  {
    domain: 'LITERATURE',
    intelligenceRows: [
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Intrapersonal', pctRow: 206 },
      { label: 'Gross Motor', pctRow: 220 },
    ],
    leftCareerRows: [351, 352],
    rightCareerRows: [386, 387],
  },
];

export const CAREER_GUIDE_PAGE39_DOMAINS: CareerMatrixDomainSpec[] = [
  {
    domain: 'MATHEMATICS & ANALYST',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Imagination', pctRow: 119 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [255, 256, 257, 258, 259],
    rightCareerRows: [287, 288, 289, 290, 291],
  },
  {
    domain: 'MANAGEMENT',
    intelligenceRows: [
      { label: 'Visual/Spatial', pctRow: 194 },
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Logical', pctRow: 187 },
      { label: 'Linguistic', pctRow: 180 },
    ],
    leftCareerRows: [260, 261, 262],
    rightCareerRows: [292, 293, 294],
  },
  {
    domain: 'PUBLIC & POLITICAL AFFAIRS',
    intelligenceRows: [
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Visual/Spatial', pctRow: 194 },
      { label: 'Logical', pctRow: 187 },
    ],
    leftCareerRows: [263, 264, 265, 266],
    rightCareerRows: [295, 296, 297],
  },
  {
    domain: 'PSYCHOLOGY',
    intelligenceRows: [
      { label: 'Intrapersonal', pctRow: 206 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Visual/Spatial', pctRow: 194 },
      { label: 'Imagination', pctRow: 119 },
    ],
    leftCareerRows: [267, 268, 269],
    rightCareerRows: [298, 299, 300, 301],
  },
  {
    domain: 'FOREIGN LANGUAGE',
    intelligenceRows: [
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Visual/Spatial', pctRow: 194 },
      { label: 'Interpersonal', pctRow: 212 },
    ],
    leftCareerRows: [270, 271, 272, 273, 274],
    rightCareerRows: [302, 303, 304, 305, 306],
  },
  {
    domain: 'SPORTS',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Gross Motor', pctRow: 220 },
      { label: 'Fine Motor', pctRow: 219 },
      { label: 'Imagination', pctRow: 119 },
    ],
    leftCareerRows: [275, 276, 277],
    rightCareerRows: [307, 308, 309],
  },
  {
    domain: 'DEFENCE',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [278, 279, 280, 281],
    rightCareerRows: [310, 311, 312, 313, 314],
  },
  {
    domain: 'Food and Beverages',
    intelligenceRows: [
      { label: 'Logical', pctRow: 187 },
      { label: 'Linguistic', pctRow: 180 },
      { label: 'Interpersonal', pctRow: 212 },
      { label: 'Intrapersonal', pctRow: 206 },
    ],
    leftCareerRows: [282, 283, 284, 285],
    rightCareerRows: [315, 316, 317],
  },
];

export const LEADERSHIP_PAGE_TEXT = {
  objectDriven: {
    title: 'OBJECT DRIVEN',
    sub: 'MOTIVE LEADING',
    bullets: [
      'A person based on "Action" is motive leading and object driven',
      'They are easy to teach',
      'They are quick in responding and completing the task',
      'They are good at analysing situations',
      'They are motivated by goal, targets and winning challenges',
      'They have a rational thought process',
      'They have more courage or strategy and they first act and then think',
    ],
    tips: [
      'Talk specific with such people',
      'Emotional awards & punishments are suggested',
      'Encourage to think before they act',
      'Give reasons why must do or learn something',
      'Set Object: self-guide and motivate to achieve goals',
    ],
  },
  conceptDriven: {
    title: 'CONCEPT DRIVEN',
    sub: 'THOUGHT LEADING',
    bullets: [
      'A person based on "thoughts" is thought leading and concept driven',
      'They think first and then act',
      'It is difficult to teach them as they have lots of questions. It is difficult for them to be focused.',
      'It is difficult to make them do things in a hurry',
      'They are good at visualizing situations',
      'They are motivated by emotional rewards, relationships and sense of belonging',
      'They have emotional thought process',
    ],
    tips: [
      'Use a stop watch to cut excess overthinking',
      'Avoid criticising them if they are wrong',
      'Record thoughts on paper and logically decide',
      'Should be dealt patiently - instructions should be repeated until they speak their mind',
    ],
  },
  taskOriented: {
    title: 'TASK ORIENTED',
    bullets: [
      'They follow one way communication',
      'Stringent leaders highly focused on objective; they are not easily distracted',
      'They may be callous and unaffected towards feelings of others while performing a task',
      'Task oriented leaders are driven by tasks, goals and targets',
    ],
  },
  relationshipOriented: {
    title: 'RELATIONSHIP ORIENTED',
    bullets: [
      'Relationship oriented leaders are driven by relationships, people and emotions',
      'Generous leaders, highly focused on people; they can be easily diverted',
      'They are compassionate and consider feelings of others while performing a task',
      'They follow two way communication',
    ],
  },
};

export const THOUGHT_PROCESS_ITEMS = [
  {
    key: 'action',
    engineRow: 61,
    title: 'ACTION',
    color: '#DC2626',
    desc: "It's your ability to plan and execute your goals. The way you deal with yourself and others.",
  },
  {
    key: 'thinking',
    engineRow: 60,
    title: 'THINKING',
    color: '#2563EB',
    desc: "It's your ability to apply logical and imaginary thinking. It indicates the way you think.",
  },
  {
    key: 'tactile',
    engineRow: 62,
    title: 'TACTILE',
    color: '#15803D',
    desc: "It's your ability to play with your own body, hand movements, gestures and eye-hand co-ordination.",
  },
  {
    key: 'auditory',
    engineRow: 63,
    title: 'AUDITORY',
    color: '#D97706',
    desc: "It's your ability to process the information through listening and speaking mode. It also deals with processing the information through your ears.",
  },
  {
    key: 'visual',
    engineRow: 64,
    title: 'VISUAL',
    color: '#7C3AED',
    desc: "It's your ability to see, visualize, imagine and understand things. It also deals with processing the information through your eyes.",
  },
];

export const MAKING_SENSE_TEXT = {
  intro:
    'Sense plays an important part in our life. Our Brain receives all information through these five senses. If one comes to know weak and strong senses then they can be used accordingly and help an individual to achieve excellence in life.',
  items: [
    {
      engineRow: 431,
      title: 'Taste',
      desc: 'Tasting abilities, quality of food and beverages',
      color: '#3F7D20',
    },
    {
      engineRow: 432,
      title: 'Smell',
      desc: 'Smelling various fragrances, aroma etc.',
      color: '#4B8E27',
    },
    {
      engineRow: 433,
      title: 'Touch',
      desc: 'Kinesthetic or touch and feel sensation',
      color: '#579F2E',
    },
    {
      engineRow: 434,
      title: 'Listen',
      desc: 'Auditory, spoken communication',
      color: '#2E6A14',
    },
    {
      engineRow: 435,
      title: 'See',
      desc: 'Visual, graphics, sight etc.',
      color: '#6BB03A',
    },
  ],
};

export const REPORT_SUMMARY_TEXT = {
  thankYou:
    'We take this opportunity to thank you for choosing us to be with you in your endeavour to explore the Innate genius in you/your child. It would be our pleasure to serve you and your acquaintances to maximize your potential through our services in the fields of Multiple Intelligences Evaluation. To serve you better in this noble endeavour we would request you to spare some time to submit your feedback and experience. We value your response, advice and testimonial. Thank You!',
  closingPrompt: 'What would create greater possibilities in your life if you choose it today?',
};
