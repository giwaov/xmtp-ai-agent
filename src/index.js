import 'dotenv/config';
import { Agent } from '@xmtp/agent-sdk';
import { getTestUrl } from '@xmtp/agent-sdk/debug';
import Groq from 'groq-sdk';

// Initialize Groq (FREE!)
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Agent configuration
const AGENT_NAME = process.env.AGENT_NAME || 'GiwaxBot';
const AGENT_PERSONALITY = process.env.AGENT_PERSONALITY || 
  'You are a helpful AI assistant communicating via XMTP. Be concise and friendly.';
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

// Store conversation history per user (in-memory, resets on restart)
const conversationHistory = new Map();

// Get or create conversation history for a user
function getHistory(senderAddress) {
  if (!conversationHistory.has(senderAddress)) {
    conversationHistory.set(senderAddress, [
      { role: 'system', content: AGENT_PERSONALITY }
    ]);
  }
  return conversationHistory.get(senderAddress);
}

// Generate AI response
async function generateResponse(senderAddress, userMessage) {
  const history = getHistory(senderAddress);
  
  // Add user message to history
  history.push({ role: 'user', content: userMessage });
  
  // Keep only last 20 messages to avoid token limits
  if (history.length > 21) {
    const systemPrompt = history[0];
    history.splice(1, history.length - 20);
    history[0] = systemPrompt;
  }
  
  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: history,
      max_tokens: 500,
      temperature: 0.7,
    });
    
    const assistantMessage = completion.choices[0]?.message?.content || 
      "I'm having trouble thinking right now. Try again!";
    
    // Add assistant response to history
    history.push({ role: 'assistant', content: assistantMessage });
    
    return assistantMessage;
  } catch (error) {
    console.error('OpenAI Error:', error.message);
    return `Sorry, I encountered an error: ${error.message}`;
  }
}

// Handle special commands
function handleCommand(message) {
  const cmd = message.toLowerCase().trim();
  
  if (cmd === '/help' || cmd === 'help') {
    return `👋 Hi! I'm ${AGENT_NAME}, an AI assistant on XMTP.

**Commands:**
• \`/help\` - Show this message
• \`/clear\` - Clear conversation history
• \`/about\` - Learn about me

Just send me any message and I'll respond! 🤖`;
  }
  
  if (cmd === '/about' || cmd === 'about') {
    return `🤖 **${AGENT_NAME}**

I'm an AI-powered agent running on XMTP, the decentralized messaging protocol.

• End-to-end encrypted messaging
• Powered by Groq (Llama 3.3 70B) - FREE & Fast!
• Built by @0xGiwax

Learn more: https://xmtp.org`;
  }
  
  if (cmd === '/clear' || cmd === 'clear history') {
    return 'CLEAR_HISTORY';
  }
  
  return null;
}

// Main function
async function main() {
  console.log(`\n🤖 Starting ${AGENT_NAME}...\n`);
  
  // Validate environment
  if (!process.env.GROQ_API_KEY) {
    console.error('❌ GROQ_API_KEY is required. Get one FREE at https://console.groq.com');
    process.exit(1);
  }
  
  // Create XMTP agent
  const agent = await Agent.createFromEnv({
    env: process.env.XMTP_ENV || 'dev',
  });
  
  // Handle text messages
  agent.on('text', async (ctx) => {
    const userMessage = ctx.content;
    const senderAddress = ctx.message.senderAddress;
    
    console.log(`📩 Message from ${senderAddress.slice(0, 8)}...: ${userMessage}`);
    
    // Check for commands
    const commandResponse = handleCommand(userMessage);
    
    if (commandResponse === 'CLEAR_HISTORY') {
      conversationHistory.delete(senderAddress);
      await ctx.sendText('🧹 Conversation history cleared! Fresh start.');
      console.log(`🧹 Cleared history for ${senderAddress.slice(0, 8)}...`);
      return;
    }
    
    if (commandResponse) {
      await ctx.sendText(commandResponse);
      return;
    }
    
    // Generate AI response
    console.log(`🤔 Thinking...`);
    const response = await generateResponse(senderAddress, userMessage);
    
    await ctx.sendText(response);
    console.log(`✅ Sent response to ${senderAddress.slice(0, 8)}...`);
  });
  
  // Handle agent start
  agent.on('start', () => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✅ ${AGENT_NAME} is running!`);
    console.log(`📬 Address: ${agent.address}`);
    console.log(`🔗 Test: ${getTestUrl(agent.client)}`);
    console.log(`🌐 Environment: ${process.env.XMTP_ENV || 'dev'}`);
    console.log(`🧠 Model: ${MODEL}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n💬 Waiting for messages...\n');
  });
  
  // Start the agent
  await agent.start();
}

// Run
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
