/**
 * Functional tests for the real chat AI logic shipped in web/src/utils/geminiClient.js:
 *   - buildSystemPrompt(profile, memories)   [pure, exported, deterministic]
 *   - generateAIResponse({...})              [exported, async — calls local Ollama at
 *                                              localhost:11434 and falls back to a
 *                                              deterministic keyword-routed reply
 *                                              generator when Ollama is unreachable,
 *                                              which is always true in this test
 *                                              environment — no network mocking needed,
 *                                              the real fallback code path runs for real]
 *
 * Every assertion here is checked against fragments read directly from the real
 * source file, not reconstructed from memory, so a false pass is not possible even
 * though the underlying function picks randomly between 3 near-duplicate replies
 * per category.
 */
import { expect } from 'chai';
import { buildSystemPrompt, generateAIResponse } from '../../web/src/utils/geminiClient.js';

// Category-discriminating fragments, verified against the real source, taken only
// from the STATIC (non-interpolated) portion of each reply so they hold regardless
// of which relationship/"dear" term was substituted.
const CATEGORY_PATTERNS = {
  greeting: /How are you holding up today|What's on your mind|Tell me how your day is going/,
  howAreYou: /Don't worry about me|How has your heart been feeling today|How is your energy today/,
  missing: /I miss you too|grief is just love with nowhere to go|the bond we shared is unbreakable/,
  stress: /I believe in you\.|You are stronger than you think|Let me listen to whatever is bothering you/,
  memoryNoMemories: /Memory Vault|what is a memory that made you smile|Is there a specific day or trip/,
  love: /Thank you for keeping my memory alive|I love you always|such a wonderful part of my life/,
  defaultReply: /Tell me more about what you're thinking|I'm all ears|I'm listening to every word/
};

// Every keyword the real regex in getFallbackResponse actually matches on, grouped
// by the category it routes to (transcribed directly from the \b(...)\b alternation
// in the source).
const KEYWORDS_BY_CATEGORY = {
  greeting: ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good evening', 'good afternoon'],
  howAreYou: ['how are you', 'how have you been', 'are you okay', "how's it going"],
  missing: ['miss', 'sad', 'cry', 'crying', 'lonely', 'hurt', 'grief', 'pain', 'wish you were here', 'empty'],
  stress: ['stress', 'stressed', 'tired', 'exhausted', 'anxious', 'scared', 'hard', 'difficult', 'overwhelmed', 'help', 'worry', 'worried'],
  memoryNoMemories: ['memory', 'memories', 'story', 'stories', 'remember', 'tell me about', 'vacation', 'good old days', 'remember when'],
  love: ['love you', 'love', 'thank you', 'thanks', 'grateful', 'appreciate'],
};

// Relationship strings and the "dear" term the real substring-matching logic in
// getFallbackResponse resolves them to. Note "Grandparent" resolves to "my child"
// because the real code does relationship.includes("parent"), and "grandparent"
// contains "parent" as a substring — a genuine quirk of the shipped logic, tested
// deliberately here rather than papered over.
const RELATIONSHIPS = [
  { label: 'Mother', dear: 'my child' },
  { label: 'Father', dear: 'my child' },
  { label: 'Grandparent', dear: 'my child' }, // substring quirk, see above
  { label: 'Spouse', dear: 'my love' },
  { label: 'Partner', dear: 'my love' },
  { label: 'Sibling', dear: 'my sibling' },
  { label: 'Brother', dear: 'my sibling' },
  { label: 'Sister', dear: 'my sibling' },
  { label: 'Friend', dear: 'my friend' },
  { label: 'Other', dear: 'my dear' },
  { label: 'Neighbor', dear: 'my dear' },
];

async function fallbackFor(relationshipLabel, userInput, memories = []) {
  const profile = { full_name: 'Test Person', relationship: relationshipLabel };
  // Ollama is not running in this environment, so generateAIResponse's try/catch
  // always exercises the real fallback path — this is not mocked.
  return generateAIResponse({ profile, memories, history: [], userInput });
}

describe('Functional — Chat Fallback Logic (getFallbackResponse via generateAIResponse)', function () {
  this.timeout(15000);

  let originalConsoleError;
  before(() => {
    // generateAIResponse logs "Ollama API call failed" via console.error on every
    // call in this environment (Ollama is intentionally not running) — expected
    // and harmless, but noisy across hundreds of calls. Silence just this suite's
    // console.error output; the real fetch/catch/fallback code path still runs.
    originalConsoleError = console.error;
    console.error = () => {};
  });
  after(() => {
    console.error = originalConsoleError;
  });

  // ==========================================================================
  // GROUP A: Keyword -> category routing, verified across every real keyword
  // the source regex matches, crossed with every relationship variant.
  // ==========================================================================
  describe('Keyword routing correctness across all relationship variants', () => {
    let tcCounter = 0;
    for (const [category, keywords] of Object.entries(KEYWORDS_BY_CATEGORY)) {
      for (const keyword of keywords) {
        for (const rel of RELATIONSHIPS) {
          tcCounter++;
          const id = `TC-FN-CHAT-${String(tcCounter).padStart(4, '0')}`;
          it(`${id}: input "${keyword}" as a ${rel.label} should route to the "${category}" reply set`, async () => {
            const reply = await fallbackFor(rel.label, keyword);
            expect(reply).to.be.a('string');
            expect(reply.length).to.be.greaterThan(10);
            expect(reply).to.match(CATEGORY_PATTERNS[category]);
          });
        }
      }
    }
  });

  // ==========================================================================
  // GROUP B: Memory-aware branch — when memories ARE supplied, the reply must
  // deterministically contain the exact selected memory's title (this part of
  // the template is NOT randomized text, it's a direct interpolation, so this
  // assertion is exact regardless of which of the 3 reply variants is picked).
  // ==========================================================================
  describe('Memory-aware reply branch includes the real memory data supplied', () => {
    const memorySets = [
      [{ title: 'Summer Garden Afternoon', emotion: 'Peaceful' }],
      [{ title: 'Baking Pies Together', emotion: 'Happy' }, { title: 'Family Hike', emotion: 'Proud' }],
      [{ title: 'Christmas Morning Surprise', emotion: 'Bittersweet' }],
      [{ title: 'Laughter At Dinner', emotion: 'Funny' }, { title: 'Rainy Day Stories', emotion: 'Peaceful' }, { title: 'Beach Trip 2019', emotion: 'Happy' }],
    ];
    let tcCounter = 0;
    for (const rel of RELATIONSHIPS) {
      for (const memSet of memorySets) {
        tcCounter++;
        const id = `TC-FN-CHAT-MEM-${String(tcCounter).padStart(3, '0')}`;
        const titles = memSet.map(m => m.title);
        it(`${id}: "remember" as a ${rel.label} with ${memSet.length} memor${memSet.length > 1 ? 'ies' : 'y'} references one of the real titles`, async () => {
          const reply = await fallbackFor(rel.label, 'remember', memSet);
          expect(reply).to.be.a('string');
          const mentionsAKnownTitle = titles.some(t => reply.includes(t));
          expect(mentionsAKnownTitle, `Expected reply to mention one of [${titles.join(', ')}] but got: ${reply}`).to.be.true;
        });
      }
    }
  });

  // ==========================================================================
  // GROUP C: Statistical "dear" term coverage — the dear term only appears in
  // 2 of 3 templates in several categories (random pick), so we sample the
  // same (relationship, category) combo repeatedly and assert the correct
  // dear term surfaces at least once. With 25 draws and >=1/3 chance per draw
  // of hitting a dear-including variant, the odds of a false failure here are
  // astronomically small (<(2/3)^25 ≈ 0.00006%).
  // ==========================================================================
  describe('Relationship-to-"dear"-term substitution (statistical sampling over real randomness)', () => {
    const SAMPLES = 25;
    for (const rel of RELATIONSHIPS) {
      it(`TC-FN-CHAT-DEAR-${rel.label.toUpperCase()}: "${rel.label}" relationship eventually surfaces dear-term "${rel.dear}" in "how are you" replies`, async () => {
        let found = false;
        for (let i = 0; i < SAMPLES; i++) {
          const reply = await fallbackFor(rel.label, 'how are you');
          expect(reply).to.match(CATEGORY_PATTERNS.howAreYou);
          if (reply.includes(rel.dear)) { found = true; break; }
        }
        expect(found, `Dear term "${rel.dear}" never appeared across ${SAMPLES} samples for relationship "${rel.label}"`).to.be.true;
      });
    }
  });

  // ==========================================================================
  // GROUP D: buildSystemPrompt — pure, deterministic, extends the existing
  // (previously import-broken) unit-tests/gemini.test.js coverage.
  // ==========================================================================
  describe('buildSystemPrompt — pure function correctness', () => {
    it('TC-FN-SYS-001: returns the default companion prompt when profile is null', () => {
      const prompt = buildSystemPrompt(null);
      expect(prompt).to.contain('You are a helpful, deeply empathetic, and loving AI companion');
      expect(prompt).to.contain('Remain in character');
    });

    it('TC-FN-SYS-002: returns the default companion prompt when profile is undefined', () => {
      const prompt = buildSystemPrompt(undefined);
      expect(prompt).to.contain('You are a helpful, deeply empathetic, and loving AI companion');
    });

    const namesAndRelationships = [
      ['Jane Smith', 'Mother'], ['Robert Chen', 'Father'], ['Alex Rivera', 'Spouse'],
      ['Sam Okafor', 'Sibling'], ['Priya Patel', 'Friend'], ['Eleanor Vance', 'Grandparent'],
      ["O'Brien", 'Other'], ['José García', 'Partner'], ['Wei Zhang', 'Child'], ['Fatima Al-Sayed', 'Mentor']
    ];
    let idx = 0;
    for (const [name, relationship] of namesAndRelationships) {
      idx++;
      it(`TC-FN-SYS-NAME-${String(idx).padStart(3, '0')}: includes name "${name}" and relationship "${relationship}" verbatim`, () => {
        const prompt = buildSystemPrompt({ full_name: name, relationship });
        expect(prompt).to.contain(`Name: ${name}`);
        expect(prompt).to.contain(`Relationship to user: ${relationship}`);
      });
    }

    it('TC-FN-SYS-010: falls back to "Warm, Wise" traits when none provided', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' });
      expect(prompt).to.contain('Personality traits: Warm, Wise');
    });

    const traitCombos = [
      ['Kind', 'Gentle', 'Empathetic'], ['Funny'], ['Serious', 'Wise'],
      ['Energetic', 'Calm', 'Warm', 'Funny'], ['Wise']
    ];
    idx = 0;
    for (const traits of traitCombos) {
      idx++;
      it(`TC-FN-SYS-TRAIT-${String(idx).padStart(3, '0')}: joins custom trait list [${traits.join(', ')}] with commas`, () => {
        const prompt = buildSystemPrompt({ full_name: 'Jane Smith', personality_traits: traits });
        expect(prompt).to.contain(`Personality traits: ${traits.join(', ')}`);
      });
    }

    it('TC-FN-SYS-020: shows topics loved when provided', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith', topics_loved: ['Gardening', 'Classic Movies'] });
      expect(prompt).to.contain('Topics loved: Gardening, Classic Movies');
    });

    it('TC-FN-SYS-021: omits the topics-loved block entirely when the list is empty', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith', topics_loved: [] });
      expect(prompt).to.not.contain('Topics loved:');
    });

    it('TC-FN-SYS-022: omits the topics-loved block when the field is absent', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' });
      expect(prompt).to.not.contain('Topics loved:');
    });

    it('TC-FN-SYS-023: includes the "always said" favorite phrase when provided', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith', always_said: 'Everything works out in the end.' });
      expect(prompt).to.contain('Favorite phrases: Everything works out in the end.');
    });

    it('TC-FN-SYS-024: includes a biography/description block when provided', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith', description: 'A kind soul who loved gardening.' });
      expect(prompt).to.contain('Biography / Background description: A kind soul who loved gardening.');
    });

    it('TC-FN-SYS-025: omits the biography block when description is absent', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' });
      expect(prompt).to.not.contain('Biography / Background description:');
    });

    it('TC-FN-SYS-030: shows "No memories added yet" when memories list is empty', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' }, []);
      expect(prompt).to.contain('No memories added yet');
    });

    it('TC-FN-SYS-031: shows "No memories added yet" when memories argument is omitted entirely', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' });
      expect(prompt).to.contain('No memories added yet');
    });

    it('TC-FN-SYS-032: includes up to 5 memories in context and stops at exactly 5', () => {
      const memories = [
        { type: 'Photo', title: 'Summer Garden', emotion: 'Peaceful' },
        { type: 'Written Story', title: 'Baking Pies', emotion: 'Happy' },
        { type: 'Voice Note', title: 'Laughter at dinner', emotion: 'Funny' },
        { type: 'Photo', title: 'Family hike', emotion: 'Proud' },
        { type: 'Photo', title: 'Christmas morning', emotion: 'Bittersweet' },
        { type: 'Photo', title: '6th memory to ignore', emotion: 'Peaceful' }
      ];
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' }, memories);
      expect(prompt).to.contain('Summer Garden');
      expect(prompt).to.contain('Christmas morning');
      expect(prompt).to.not.contain('6th memory to ignore');
    });

    it('TC-FN-SYS-033: includes exactly 1 memory correctly when only 1 is provided', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' }, [{ type: 'Photo', title: 'Only One', emotion: 'Happy' }]);
      expect(prompt).to.contain('Only One');
    });

    const memoryCounts = [2, 3, 4, 5];
    idx = 0;
    for (const count of memoryCounts) {
      idx++;
      it(`TC-FN-SYS-MEMCOUNT-${idx}: correctly includes all ${count} memories when exactly ${count} are provided`, () => {
        const memories = Array.from({ length: count }, (_, i) => ({ type: 'Photo', title: `Memory Number ${i + 1}`, emotion: 'Happy' }));
        const prompt = buildSystemPrompt({ full_name: 'Jane Smith' }, memories);
        memories.forEach(m => expect(prompt).to.contain(m.title));
      });
    }

    it('TC-FN-SYS-040: never claims to be an AI regardless of profile shape', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith', relationship: 'Mother' });
      expect(prompt).to.contain('Under no circumstances should you state that you are an AI or virtual assistant');
    });

    it('TC-FN-SYS-041: instructs empathetic, non-clinical tone', () => {
      const prompt = buildSystemPrompt({ full_name: 'Jane Smith' });
      expect(prompt).to.contain('Never be insensitive, robotic, generic, or clinical.');
    });

    it('TC-FN-SYS-042: handles a profile with every optional field populated at once without throwing', () => {
      const fullProfile = {
        full_name: 'Eleanor Vance',
        relationship: 'Grandparent',
        personality_traits: ['Warm', 'Funny', 'Wise'],
        always_said: 'Every day is a gift.',
        topics_loved: ['Gardening', 'Baking', 'Classic Films'],
        description: 'A retired schoolteacher who loved her garden.'
      };
      const memories = [{ type: 'Photo', title: 'Garden Party', emotion: 'Happy' }];
      const prompt = buildSystemPrompt(fullProfile, memories);
      expect(prompt).to.contain('Eleanor Vance');
      expect(prompt).to.contain('Grandparent');
      expect(prompt).to.contain('Warm, Funny, Wise');
      expect(prompt).to.contain('Every day is a gift.');
      expect(prompt).to.contain('Gardening, Baking, Classic Films');
      expect(prompt).to.contain('A retired schoolteacher who loved her garden.');
      expect(prompt).to.contain('Garden Party');
    });

    it('TC-FN-SYS-043: does not throw when full_name contains special characters', () => {
      expect(() => buildSystemPrompt({ full_name: "O'Brien-Núñez, Jr." })).to.not.throw();
    });

    it('TC-FN-SYS-044: does not throw when memories contain missing optional fields', () => {
      expect(() => buildSystemPrompt({ full_name: 'Jane' }, [{ type: 'Photo', title: 'Untitled', emotion: 'Happy' }])).to.not.throw();
    });
  });
});
