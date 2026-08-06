import { expect } from 'chai';
import { buildSystemPrompt } from '../../src/utils/geminiClient.js';

describe('GriefBridge Core Unit Tests - buildSystemPrompt', () => {
  
  it('TC-UNI-001: Should return default system prompt when profile is null', () => {
    const prompt = buildSystemPrompt(null);
    expect(prompt).to.contain('You are a helpful, deeply empathetic, and loving AI companion');
    expect(prompt).to.contain('Remain in character');
  });

  it('TC-UNI-002: Should incorporate profile name in system prompt', () => {
    const profile = { full_name: 'Jane Smith', relationship: 'Mother' };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.contain('Name: Jane Smith');
  });

  it('TC-UNI-003: Should incorporate relationship in system prompt', () => {
    const profile = { full_name: 'Jane Smith', relationship: 'Mother' };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.contain('Relationship to user: Mother');
  });

  it('TC-UNI-004: Should use default personality traits if none provided', () => {
    const profile = { full_name: 'Jane Smith' };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.contain('Personality traits: Warm, Wise');
  });

  it('TC-UNI-005: Should join custom personality traits with comma', () => {
    const profile = { full_name: 'Jane Smith', personality_traits: ['Kind', 'Gentle', 'Empathetic'] };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.contain('Personality traits: Kind, Gentle, Empathetic');
  });

  it('TC-UNI-006: Should display topics loved when provided', () => {
    const profile = { full_name: 'Jane Smith', topics_loved: ['Gardening', 'Classic Movies'] };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.contain('Topics loved: Gardening, Classic Movies');
  });

  it('TC-UNI-007: Should omit topics loved block if empty list', () => {
    const profile = { full_name: 'Jane Smith', topics_loved: [] };
    const prompt = buildSystemPrompt(profile);
    expect(prompt).to.not.contain('Topics loved:');
  });

  it('TC-UNI-008: Should show "No memories added yet" if memories list is empty', () => {
    const profile = { full_name: 'Jane Smith' };
    const prompt = buildSystemPrompt(profile, []);
    expect(prompt).to.contain('No memories added yet');
  });

  it('TC-UNI-009: Should include up to 5 memories in the context', () => {
    const profile = { full_name: 'Jane Smith' };
    const memories = [
      { type: 'Photo', title: 'Summer Garden', emotion: 'Peaceful' },
      { type: 'Written Story', title: 'Baking Pies', emotion: 'Happy' },
      { type: 'Voice Note', title: 'Laughter at dinner', emotion: 'Funny' },
      { type: 'Photo', title: 'Family hike', emotion: 'Proud' },
      { type: 'Photo', title: 'Christmas morning', emotion: 'Bittersweet' },
      { type: 'Photo', title: '6th memory to ignore', emotion: 'Peaceful' }
    ];
    const prompt = buildSystemPrompt(profile, memories);
    expect(prompt).to.contain('Summer Garden');
    expect(prompt).to.contain('Christmas morning');
    expect(prompt).to.not.contain('6th memory to ignore');
  });
});
