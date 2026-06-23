# ChatGPT Export Extractor

Local utility to extract complete ChatGPT conversations from exported `conversations.json` into Markdown.

## Purpose

ChatGPT long conversations may not fully load in the browser, so browser copy/print can miss earlier messages.

This tool reads the exported ChatGPT data file directly and extracts a selected conversation into Markdown.

## Setup

1. Export ChatGPT data from Settings → Data Controls → Export data.
2. Download and unzip the export.
3. Copy `conversations.json` into:

```txt
input/conversations.json