import fs from "fs";

const INPUT_DIR = "input";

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

const query = process.argv[2];

if (!query) {
  console.log('Usage: npm run find -- "session name or keyword"');
  process.exit(1);
}

const conversations = loadConversations();
const normalizedQuery = query.toLowerCase();

const titleMatches = [];
const textMatches = [];

conversations.forEach((conversation, index) => {
  const title = conversation.title || "(no title)";
  const titleHit = title.toLowerCase().includes(normalizedQuery);
  const textHit = JSON.stringify(conversation).toLowerCase().includes(normalizedQuery);

  if (titleHit) {
    titleMatches.push({ index, title });
  } else if (textHit) {
    textMatches.push({ index, title });
  }
});

console.log(`\nSearch: "${query}"\n`);

console.log(`Title matches: ${titleMatches.length}`);
titleMatches.forEach((result) => {
  console.log(`${result.index}: ${result.title} [title]`);
});

console.log(`\nText-only matches: ${textMatches.length}`);
textMatches.forEach((result) => {
  console.log(`${result.index}: ${result.title} [text]`);
});