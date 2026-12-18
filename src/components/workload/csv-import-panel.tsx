'use client';

import { useRef, useState } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { MAX_CSV_FILE_BYTES, parseUsageCsv } from '@/lib/csv/usage-csv';
import type { WorkloadLineInput } from '@/lib/schemas';

interface CsvImportPanelProps {
  onImport: (lines: WorkloadLineInput[]) => void;
}

export function CsvImportPanel({ onImport }: CsvImportPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    setError(null);
    setStatus(null);

    const file = event.target.files?.[0];
    // Reset input value so uploading the same filename again still triggers onChange.
    event.target.value = '';

    if (!file) {
      return;
    }

    const isCsvType =
      file.name.toLowerCase().endsWith('.csv') ||
      file.type === 'text/csv' ||
      file.type === 'application/vnd.ms-excel';

    if (!isCsvType) {
      setError('Please select a .csv file exported from the OpenAI or Anthropic usage console.');
      return;
    }

    if (file.size === 0) {
      setError('The selected CSV file is empty.');
      return;
    }

    if (file.size > MAX_CSV_FILE_BYTES) {
      setError('CSV file is too large (max 2 MB). Export a single month or aggregate rows first.');
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setError('Could not read that file in your browser. Please try again.');
      return;
    }

    const parsed = parseUsageCsv(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    onImport(parsed.lines);

    const notes: string[] = [];
    if (parsed.skippedModels.length > 0) {
      notes.push(`Skipped unrecognized models: ${parsed.skippedModels.slice(0, 5).join(', ')}.`);
    }
    if (parsed.truncatedCount > 0) {
      notes.push(`Kept the top 10 models by token volume (${parsed.truncatedCount} omitted).`);
    }

    setStatus(
      `Imported ${parsed.lines.length} workload ${parsed.lines.length === 1 ? 'line' : 'lines'} from ${parsed.rowCount} rows (${parsed.source} format). Review task types and quality below before calculating.${notes.length > 0 ? ` ${notes.join(' ')}` : ''}`,
    );
  }

  return (
    <Card className="mb-8 border-border">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />
              Import usage CSV (optional)
            </CardTitle>
            <CardDescription>
              Upload an OpenAI or Anthropic console usage CSV to aggregate per model into workload
              lines. Parsed 100% in your browser—files are never uploaded.
            </CardDescription>
          </div>

          <div className="shrink-0">
            <Label htmlFor="usage-csv-upload" className="sr-only">
              Upload OpenAI or Anthropic usage CSV
            </Label>
            <input
              ref={inputRef}
              id="usage-csv-upload"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Choose CSV file
            </Button>
          </div>
        </div>
      </CardHeader>

      {(error || status) && (
        <CardContent className="pt-0">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </div>
          )}
          {status && (
            <div
              role="status"
              className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              {status}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
