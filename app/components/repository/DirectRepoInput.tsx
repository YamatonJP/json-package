import { useState } from "react";
import { Card, Input, Button } from "~/components/ui";

interface DirectRepoInputProps {
  onNavigate: (owner: string, repo: string) => void;
  isLoading?: boolean;
  error?: string;
}

export function DirectRepoInput({ onNavigate, isLoading, error }: DirectRepoInputProps) {
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    const trimmed = input.trim();

    // owner/repo 形式のバリデーション
    const match = trimmed.match(/^([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$/);
    if (!match) {
      setValidationError("owner/repo 形式で入力してください（例: facebook/react）");
      return;
    }

    const [, owner, repo] = match;
    onNavigate(owner, repo);
  };

  return (
    <Card title="リポジトリを直接入力">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="owner/repo（例: facebook/react）"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            error={validationError || error}
            className="flex-1"
          />
          <Button type="submit" loading={isLoading}>
            開く
          </Button>
        </div>
        <p className="text-sm text-gray-500">
          公開リポジトリの owner/repo を入力すると、直接パッケージ情報を確認できます
        </p>
      </form>
    </Card>
  );
}
