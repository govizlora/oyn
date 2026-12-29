import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createFileSystemLayer } from "typescript/fs";
import { API, formatDiagnosticsWithColorAndContext } from "typescript/sync";

const api = new API();

const virtual = new Map(
  ["README.md", "packages/react/README.md"].flatMap((file, document) =>
    [
      ...fs.readFileSync(file, "utf8").matchAll(/```(tsx?)\n([\s\S]*?)```/g),
    ].map((match, i) => [
      path.resolve(`tests/document-${document}-example-${i}.${match[1]}`),
      match[2],
    ]),
  ),
);
assert.ok(
  virtual.size >= 3,
  "Document React props, plain DOM binding and external numeric sources.",
);
const config = api.parseConfigFile("tsconfig.json");
const snapshot = api.createSnapshot({
  fileSystem: createFileSystemLayer(virtual),
  createPrograms: [
    {
      rootFiles: [...config.fileNames, ...virtual.keys()],
      compilerOptions: config.options,
    },
  ],
});
const [program] = snapshot.operation.createdPrograms;
const diagnostics = [
  ...config.errors,
  ...program.getProgramDiagnostics(),
  ...program.getGlobalDiagnostics(),
  ...program.getSyntacticDiagnostics(),
  ...program.getSemanticDiagnostics(),
];
const message = formatDiagnosticsWithColorAndContext(diagnostics, api);
api.close();
assert.equal(diagnostics.length, 0, message);
console.log(`PASS: ${virtual.size} README examples and API type checks.`);
