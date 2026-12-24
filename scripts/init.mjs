import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const repository = "https://github.com/EasyTier/EasyTier.git";
const revision = "2d5d1c9ee8538dbed4e3111f4f19e73a279a7d3c";
const checkout = path.resolve("EasyTier");
const workspace = path.join(checkout, "easytier-js");
const env = { ...process.env, RUSTUP_TOOLCHAIN: "1.95.0" };

function run(command, args, options = {}) {
	return execFileSync(command, args, { stdio: "inherit", env, ...options });
}

function git(...args) {
	return run("git", ["-C", checkout, ...args], {
		encoding: "utf8",
		stdio: "pipe",
	}).trim();
}

async function download(url, file, checksum) {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to download ${url}: ${response.status}`);
	}

	const data = Buffer.from(await response.arrayBuffer());
	if (createHash("sha256").update(data).digest("hex") !== checksum) {
		throw new Error(`Checksum mismatch for ${url}`);
	}

	writeFileSync(file, data, { flag: "wx" });
}

async function prepareWorkersBuild() {
	const cargoBin = path.join(homedir(), ".cargo", "bin");
	const local = path.join(homedir(), ".local");
	const rustupInit = path.join(cargoBin, "rustup-init");
	const protocArchive = path.join(local, "protoc-35.1.zip");

	mkdirSync(cargoBin, { recursive: true });
	mkdirSync(local, { recursive: true });

	await download(
		"https://static.rust-lang.org/rustup/archive/1.29.3/x86_64-unknown-linux-gnu/rustup-init",
		rustupInit,
		"b1c8cb14e30889e7e2999e6b69e62d9e9b9ffc0f4df8180564d306d9680e6c55",
	);

	try {
		chmodSync(rustupInit, 0o755);
		run(rustupInit, [
			"-y",
			"--no-modify-path",
			"--profile", "minimal",
			"--default-toolchain", "1.95.0",
			"--target", "wasm32-wasip1",
		]);
	} finally {
		rmSync(rustupInit);
	}

	await download(
		"https://github.com/protocolbuffers/protobuf/releases/download/v35.1/protoc-35.1-linux-x86_64.zip",
		protocArchive,
		"6930ebf62bd4ea607b98fff052596c6ee564b9835b4ce172c75a3f53ae9d91b7",
	);

	try {
		run("unzip", ["-qo", protocArchive, "-d", local]);
	} finally {
		rmSync(protocArchive);
	}

	env.PATH = [
		cargoBin,
		path.join(local, "bin"),
		env.PATH,
	].join(path.delimiter);
}

if (!existsSync(checkout)) {
	run("git", ["clone", "--depth", "1", repository]);
}

if (git("status", "--porcelain", "--untracked-files=no")) {
	throw new Error(`The EasyTier checkout at ${checkout} has local changes`);
}

if (git("rev-parse", "HEAD") !== revision) {
	run("git", ["-C", checkout, "fetch", "--depth", "1", "origin", revision]);
	run("git", ["-C", checkout, "checkout", "--detach", revision]);
}

console.log(`EasyTier source: ${revision}`);

if (env.WORKERS_CI === "1") {
	await prepareWorkersBuild();
}

run("pnpm", [
	"--filter", "@easytier/cloudflare...",
	"install", "--frozen-lockfile",
], { cwd: workspace });

run("pnpm", [
	"--filter", "@easytier/cloudflare",
	"build",
], { cwd: workspace });
