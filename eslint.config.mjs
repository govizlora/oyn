import parser from "@babel/eslint-parser";
import importX from "eslint-plugin-import-x";

function boundaries(files, allowed, paths = []) {
  const regex = `^(?!\\.|${allowed.join("$|")}$)`;
  return {
    files: [files],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ regex }], paths }],
    },
  };
}

export default [
  {
    files: ["packages/*/src/**/*.{ts,tsx}"],
    languageOptions: {
      parser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: { parserOpts: { plugins: ["typescript", "jsx"] } },
      },
    },
    plugins: { "import-x": importX },
    rules: {
      "import-x/no-relative-packages": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            ":matches(ImportExpression, TSImportType)[source.value=/^[^.]/]",
          message: "Use static imports so package boundaries can be checked.",
        },
        {
          selector: "ImportDeclaration[source.value='@oyn/materials']",
          message: "Only re-export materials from the React entry point.",
        },
      ],
    },
  },
  boundaries("packages/core/src/**/*.{ts,tsx}", []),
  boundaries(
    "packages/materials/src/**/*.{ts,tsx}",
    ["@oyn/core"],
    [
      {
        name: "@oyn/core",
        allowTypeImports: true,
        allowImportNames: ["createParameters"],
      },
    ],
  ),
  boundaries("packages/react/src/**/*.{ts,tsx}", ["react", "@oyn/core"]),
  boundaries("packages/react/src/index.ts", [
    "react",
    "@oyn/core",
    "@oyn/materials",
  ]),
];
