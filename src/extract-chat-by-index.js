import fs from "fs";

//const INPUT_PATH = "input/conversations.json";
const OUTPUT_DIR = "output";

function loadConversations() {
  const INPUT_DIR = "input";

  if (!fs.existsSync(INPUT_DIR)) {
    console.error("Missing input/ directory");
    process.exit(1);
  }

  const files = fs
    .readdirSync(INPUT_DIR)
    .filter((file) => {
      return (
        file === "conversations.json" ||
        /^conversations-\d+\.json$/.test(file)
      );
    })
    .sort();

  if (files.length === 0) {
    console.error("No conversation files found in input/");
    console.error("Expected conversations.json or conversations-000.json files");
    process.exit(1);
  }

  const conversations = [];

  for (const file of files) {
    const filePath = `${INPUT_DIR}/${file}`;
    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (Array.isArray(data)) {
      conversations.push(...data);
    } else {
      conversations.push(data);
    }
  }

  console.log(`Loaded ${conversations.length} conversations from ${files.length} file(s)`);

  return conversations;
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

const index = Number(process.argv[2]);
const customOutputName = process.argv[3];

if (Number.isNaN(index)) {
  console.log("Usage: npm run extract -- <conversation_index> [output_file.md]");
  console.log("Example: npm run extract -- 12 recallos_full_chat.md");
  process.exit(1);
}

const conversations = loadConversations();
const conversation = conversations[index];

if (!conversation) {
  console.error(`No conversation found at index ${index}`);
  process.exit(1);
}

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

messages.sort((a, b) => a.createTime - b.createTime);

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const title = conversation.title || "extracted_chat";
const outputFile =
  customOutputName || `${sanitizeFileName(title)}_${index}.md`;

const outputPath = `${OUTPUT_DIR}/${outputFile}`;

const markdown = [
  `# ${title}`,
  "",
  `Conversation index: ${index}`,
  "",
  ...messages.map((message) => {
    return `## ${message.role}\n\n${message.text}`;
  })
].join("\n\n---\n\n");

fs.writeFileSync(outputPath, markdown, "utf8");

console.log(`Extracted conversation: ${title}`);
console.log(`Messages: ${messages.length}`);
console.log(`Output: ${outputPath}`);