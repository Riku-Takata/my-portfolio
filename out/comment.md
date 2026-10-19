<!-- harness:verify -->

## ❌ 検証不合格

| チェック            | 結果 | 内容                               |
| ------------------- | ---- | ---------------------------------- |
| protected           | ✅   | -                                  |
| build               | ✅   | 終了コード 0(npm run build)        |
| floor               | ✅   | 終了コード 0(floor.py)             |
| secrets             | ✅   | 終了コード 0(secret_scan.py)       |
| unit-tests          | ✅   | 終了コード 0(npm test)             |
| new-warnings:tsc    | ❌   | 結果がない(ツールの実行に失敗した) |
| new-warnings:eslint | ❌   | 結果がない(ツールの実行に失敗した) |
