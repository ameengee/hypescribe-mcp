---
name: hypescribe-transcription
description: Transcribe audio and video with HypeScribe, then search, read and summarise the results. Use when the user wants a recording turned into text, asks what was said in a meeting or podcast, or refers to something in their HypeScribe library.
---

# Transcribing with HypeScribe

HypeScribe is the user's own transcript library. Everything these tools reach
belongs to the account that authorized this connection — there is no way to
address anyone else's recordings, and no parameter that changes whose library
you are in.

## Adding media

Pick the path by where the media already is.

### It is on the web

```
transcribe_url(url: "https://…", title?: "Weekly sync")
```

Works for direct media links, YouTube, and public cloud-storage shares.
HypeScribe downloads it server-side. Returns a `file_id` immediately.

### The user gave you a file

Three steps, in order:

1. `create_upload(filename: "standup.m4a", mime_type: "audio/mp4", size_bytes: 8123456)`
   → returns `file_id`, `upload_url`, `content_type`.
2. `PUT` the raw bytes to `upload_url` with header `Content-Type: <content_type>`.
   The header must match exactly — it is signed into the URL, and a mismatch
   is rejected by storage with a 403.
3. `start_transcription(file_ids: ["<file_id>"])`

Do not call `start_transcription` before the PUT returns 2xx. It verifies the
bytes arrived and will tell you if they have not.

If you cannot make an HTTP request yourself, say so and give the user the
`upload_url` — it is valid for an hour.

## Waiting for the result

Transcription takes minutes, not seconds. It runs in the background.

```
get_transcription_status(file_id: "…")
```

While it runs this returns `ready: false`, a `progress` percentage and
`poll_after_seconds`. Wait roughly that long before asking again. Do not poll
in a tight loop and do not block the conversation on it — it is fine to tell
the user it is processing and let them come back.

When it is done you get the HypeScribe `url` and a `short_summary`. Give the
user the link. Use `fetch` if they want the actual content.

## Working with existing recordings

- `search(query)` — find a recording by topic, participant or phrase.
- `fetch(id)` — the transcript text, summary and action items for one recording.
  Pass `include_transcript: false` when the summary is enough; a long
  transcript is a lot of tokens.
- `list_transcripts(limit, folder_id, favorites_only, status)` — browse, or
  check what is still processing.
- `list_folders()` — resolve a folder the user names in words into an id.

## Things worth knowing

**Links.** The `url` in every result already points at the right HypeScribe
domain for this user. Use it as given; do not rebuild it from an id.

**Credits.** Transcribing spends the user's credits. If an account is out, the
tool says so and gives an upgrade link — relay that and stop. Retrying will not
succeed.

**Plan limits.** A free account gets the first 15 minutes of a transcript. When
that happens the result carries `truncated_by_plan: true`; say the transcript
is longer than what you can see rather than presenting it as complete.

**Failures and retries.** A failed transcription reports `status: "failed"`,
`failure_reason` and `retryable`. If `retryable` is false, explain why and
ask for corrected media; re-uploading the same broken file will fail again.
For an access failure, ask the user to open sharing before retrying.

When the user asks to retry an existing recording, use its existing id:

```
start_transcription(file_ids: ["<failed file_id>"], retry_failed: true)
```

This works for links as well as uploads. It charges for a fresh attempt and
replaces the failed library entry only after the new attempt is queued. Do
not create another upload or submit the source as a new recording.
Poll the returned `poll_file_ids`, including retries already in progress.
Submit `deferred_file_ids` in a later call; these were not attempted yet.
If a response lists `retry_unknown_file_ids`, check their status first:
the request may have queued work before its response was lost.
An old id may report `replacement_file_id`; poll that replacement instead.
If credits are insufficient, relay the refusal and stop; the failed entry
stays in the library.
