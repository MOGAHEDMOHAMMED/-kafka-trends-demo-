# Kafka Trends Demo

A small educational social-feed app that shows how Kafka events can drive live popularity rankings. It uses Node.js, Express, KafkaJS, Socket.IO, and plain HTML/CSS/JavaScript. The five posts are mock data; no database, Docker, React, or Hadoop is involved.

## About
Real-time social media trend tracking using Apache Kafka,
Node.js, Express, and Socket.IO.

## What you need

- [Node.js](https://nodejs.org/en/download) 20 or newer, including npm.
- A local [Apache Kafka](https://kafka.apache.org/quickstart/) broker. The default connection is `localhost:9092`.
- Java 17 or newer **if you are setting up Kafka 4.x from its downloaded files**. Check with `java -version`.

You do not need Docker, Hadoop, a database, or a frontend build tool. On Windows, the Kafka shell commands below can be run in WSL; the simplest setup is to run Node and Kafka in WSL together.

## 1. Start Kafka

**Already have Kafka installed?** Start your existing broker using its usual configuration, then skip to the connection check below. Do not format an existing Kafka data directory.

**Starting from a fresh installation?** Download the binary release from the [official Kafka downloads page](https://kafka.apache.org/downloads/). The following is an example for Kafka 4.4.0 on Linux, macOS, or WSL. If you download a different version, use that archive name and directory instead. These commands are run from the directory where you saved the archive:

```bash
tar -xzf kafka_2.13-4.4.0.tgz
cd kafka_2.13-4.4.0
java -version
```

For a **new, unformatted** local Kafka installation, create a cluster ID and format its storage once:

```bash
KAFKA_CLUSTER_ID="$(bin/kafka-storage.sh random-uuid)"
bin/kafka-storage.sh format --standalone -t "$KAFKA_CLUSTER_ID" -c config/server.properties
```

Start the broker and leave this terminal open:

```bash
bin/kafka-server-start.sh config/server.properties
```

In another terminal, still in the Kafka installation directory, check that it answers at the expected address:

```bash
bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
```

An empty topic list is fine. A connection error means the broker has not started, is using another port, or is advertising an address your machine cannot reach. The app creates its own `post-views` topic on startup (one partition, replication factor one), so you do not normally need to create it by hand. If your Kafka account cannot create topics, create `post-views` yourself before starting the app.

## 2. Install and run the app

Open a **new terminal** in the downloaded repository. If `kafka-trends-demo` is a subdirectory, enter it first; if it is the repository root, stay there. Then run:

```bash
npm ci
npm start
```

`npm ci` installs the exact dependency versions in `package-lock.json`. Open <http://localhost:3000> when the server prints its URL. The Kafka broker must remain running in its own terminal. Stop either process with `Ctrl+C`.

### Configuration

The defaults are `KAFKA_BROKERS=localhost:9092` and `PORT=3000`. Override them if your broker or HTTP server uses different ports. In Bash:

```bash
KAFKA_BROKERS=localhost:9092 PORT=3000 npm start
```

In PowerShell, for a Node process running on Windows:

```powershell
$env:KAFKA_BROKERS = "localhost:9092"
$env:PORT = "3000"
npm start
```

`KAFKA_BROKERS` may contain comma-separated broker addresses. `KAFKA_CLIENT_ID` and `KAFKA_GROUP_ID` are optional. All settings are shown in `.env.example`. The app does **not** load a `.env` file automatically; if you choose to use one in Bash, load it into the shell before starting:

```bash
cp .env.example .env
set -a
. ./.env
set +a
npm start
```

The local `.env` file and `node_modules` are ignored by Git.

## 3. Check that it works

The page should show five posts and a **Connected live** indicator. Click **View post** and wait for the view counter, Trending Posts list, and incoming-events log to update. Open a second tab to see the same updates there. **Simulate random activity** generates a view roughly every second; click it again to stop.

For a quick API check, this should return `404` without producing an event:

```bash
curl -i -X POST http://localhost:3000/api/posts/not-a-post/view
```

After recording a view, you can inspect the topic from your Kafka installation directory:

```bash
bin/kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic post-views
bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic post-views --from-beginning --property print.key=true
```

If the app cannot start, check `node --version`, `npm --version`, `java -version`, the broker terminal output, and `KAFKA_BROKERS`. A successful HTTP response acknowledges publication to Kafka; the displayed count changes only when the consumer receives the event.

## Architecture

```text
public/app.js (browser)
    | POST /api/posts/:postId/view
    v
src/server.js (Express) → src/producer.js → Kafka topic: post-views
                                            (key = postId)
    all browsers ← Socket.IO ← src/consumer.js ← Kafka topic
                         counts, ranking, recent events in memory
```

- `src/posts.js`: five predefined posts shared by the API and consumer validation.
- `src/kafka.js`: broker configuration and topic name.
- `src/producer.js`: creates and publishes `POST_VIEW` events.
- `src/consumer.js`: the **only** module that increments view counts, sorts rankings, and holds the recent-event log.
- `src/server.js`: Express routes, startup/shutdown, and Socket.IO wiring.
- `public/`: vanilla frontend. Socket.IO is served by the Node server.

## Event flow

1. A visitor clicks **View post**, or starts **Simulate random activity**.
2. The browser sends `POST /api/posts/<postId>/view`. Express validates the ID and asks the Kafka producer to publish an event. A successful request returns `202 Accepted`; it **does not** increment a count.
3. The producer sends JSON to `post-views`, with `postId` as its Kafka message key. Example:

   ```json
   {
     "eventId": "d1386ceb-c164-4733-a42c-9641d40c1930",
     "postId": "post-1",
     "eventType": "POST_VIEW",
     "timestamp": "2026-12-19T12:00:00.000Z"
   }
   ```

4. The Kafka consumer receives and validates the message, increments its in-memory count, ranks posts by descending views, and keeps the eight most recent events.
5. Socket.IO broadcasts the new snapshot to **all** connected browsers. Each new browser also receives the current snapshot when it connects.

## Known limitations

- Counts and the recent log live only in the server process; they reset on restart. The consumer subscribes from the latest offset for a new consumer group and does not rebuild historical counts. Reusing a group after restart also does not replay committed messages.
- This is a single-process demo. Running multiple app instances with the same consumer group would split events between them, so their in-memory counts would diverge. Production use would need durable aggregation and a shared Socket.IO adapter.
- A published event is acknowledged before the consumer updates the page. Consumer lag or a disconnected browser can delay the visible change; Socket.IO reconnects and receives the current process snapshot.
- There is no authentication, rate limit, deduplication, or exactly-once counting. Replayed/duplicate events can count more than once.
- The UI uses a Google Fonts stylesheet when online; system fonts are used when offline.
