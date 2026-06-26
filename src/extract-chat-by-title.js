import fs from "fs";

const INPUT_DIR = "input";
const OUTPUT_DIR = "output";

function loadConversations() {
  if (!fs.existsSync(INPUT_DIR)) {
    console.error("Missing input/ directory");
    process.exit(1);
  }

  const files = fs
    .readdirSync(INPUT_DIR)
    .filter((file) => /^conversations-\d+\.json$/.test(file))
    .sort();

  if (files.length === 0) {
    console.error("No conversation chunk files found in input/");
    console.error("Expected files like conversations-000.json");
    process.exit(1);
  }

  const conversations = [];

  for (const file of files) {
    const filePath = `${INPUT_DIR}/${file}`;
    const raw = fs.readFileSync(filePath, "utf8").trim();

    if (!raw) {
      console.warn(`Skipping empty file: ${filePath}`);
      continue;
    }

    const data = JSON.parse(raw);

    if (Array.isArray(data)) {
      conversations.push(...data);
    } else {
      conversations.push(data);
    }
  }

  console.log(`Loaded ${conversations.length} conversations from ${files.length} file(s)`);

  return conversations;
}

function normalize(value) {
  return String(value || "").toLowerCase().trim();
}

function sanitizeFileName(name) {
  return name
    .replace(/[<>:"/\\|?*]+/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 120);
}

function getMessageText(message) {
  const parts = message?.content?.parts || [];

  return parts
    .map((part) => {
      if (typeof part === "string") return part;
      return JSON.stringify(part, null, 2);
    })
    .join("\n\n")
    .trim();
}

function extractMessages(conversation) {
  const messages = [];

  for (const node of Object.values(conversation.mapping || {})) {
    const message = node.message;

    if (!message || !message.content) continue;

    const role = message.author?.role || "unknown";
    const text = getMessageText(message);

    if (!text) continue;

    messages.push({
      role,
      createTime: message.create_time || 0,
      text
    });
  }

  return messages.sort((a, b) => a.createTime - b.createTime);
}

function writeMarkdown(conversation, index, customOutputName) {
  const title = conversation.title || "extracted_chat";
  const messages = extractMessages(conversation);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const outputFile =
    customOutputName || `${sanitizeFileName(title)}_${index}.md`;

  const outputPath = `${OUTPUT_DIR}/${outputFile}`;

  const header = `# ${title}

Conversation index: ${index}`;

  const body = messages
    .map((message) => {
      return `## ${message.role}

${message.text}`;
    })
    .join("\n\n---\n\n");

  const markdown = `${header}

---

${body}
`;

  fs.writeFileSync(outputPath, markdown, "utf8");

  console.log(`Extracted conversation: ${title}`);
  console.log(`Conversation index: ${index}`);
  console.log(`Messages: ${messages.length}`);
  console.log(`Output: ${outputPath}`);
}

const titleQuery = process.argv[2];
const customOutputName = process.argv[3];

if (!titleQuery) {
  console.log('Usage: npm run extract -- "conversation title" [output_file.md]');
  console.log('Example: npm run extract -- "RecallOS Context Capture v1" recallos.md');
  process.exit(1);
}

const conversations = loadConversations();
const normalizedQuery = normalize(titleQuery);

const exactMatches = [];
const partialMatches = [];

conversations.forEach((conversation, index) => {
  const title = conversation.title || "(no title)";
  const normalizedTitle = normalize(title);

  if (normalizedTitle === normalizedQuery) {
    exactMatches.push({ conversation, index, title });
  } else if (normalizedTitle.includes(normalizedQuery)) {
    partialMatches.push({ conversation, index, title });
  }
});

const matches = exactMatches.length > 0 ? exactMatches : partialMatches;

if (matches.length === 0) {
  console.error(`No conversation title found for: "${titleQuery}"`);
  console.error('Try running: npm run find -- "keyword"');
  process.exit(1);
}

if (matches.length > 1) {
  console.error(`Multiple title matches found for: "${titleQuery}"`);
  console.error("Please use a more specific title.\n");

  matches.forEach((match) => {
    console.error(`${match.index}: ${match.title}`);
  });

  process.exit(1);
}

const match = matches[0];
writeMarkdown(match.conversation, match.index, customOutputName);