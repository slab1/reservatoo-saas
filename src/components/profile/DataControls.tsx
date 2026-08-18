import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  clearAppLocalStorage,
  deleteMyAccount,
  exportMyData,
} from "@/services/data-controls";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const CONFIRM_TEXT = "DELETE";

/**
 * Self-service GDPR/CCPA data controls: download a copy of your personal data
 * and request account erasure. Account deletion is intentionally destructive —
 * the user must type "DELETE" to enable the final button, and the RPC blocks
 * deletion while the user still manages restaurants or has a partner account.
 */
export default function DataControls() {
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

  const canConfirmDelete = confirmText === CONFIRM_TEXT && !deleting;

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportMyData();
      if (data == null) {
        toast.error("No data returned — nothing to export yet.");
        return;
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `reservatoo-data-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("Your data export is ready — check your downloads.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to export your data.";
      toast.error(message);
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setBlockedMessage(null);
    try {
      const result = await deleteMyAccount();

      if (!result.ok) {
        // Business response: user still manages restaurants / has a partner
        // account. Keep the confirmation open so they can transfer/archive and
        // retry; show the RPC's message so they know what blocks deletion.
        setBlockedMessage(
          result.message ?? "Account deletion is currently unavailable."
        );
        return;
      }

      toast.success("Your account and personal data have been deleted.");
      try {
        await supabase.auth.signOut();
      } catch {
        // Session is already gone (the auth row was deleted server-side).
      }
      clearAppLocalStorage();
      navigate("/");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to delete your account. Please try again.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const resetConfirmation = () => {
    setConfirmingDelete(false);
    setConfirmText("");
    setBlockedMessage(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-muted-foreground" />
            Download your data
          </CardTitle>
          <CardDescription>
            Your privacy, your rules — get a machine-readable copy of everything
            Reservatoo stores about you (profile, reservations, reviews,
            loyalty points, API usage and more).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            The export is a JSON file containing your profile, roles,
            reservations, reviews, favorites, loyalty history, contact messages
            and usage logs. Sensitive values (e.g. API key hashes) are masked.
            If something looks missing, contact{" "}
            <span className="font-medium">privacy@reservatoo.com</span> for
            assistance.
          </p>
          <Button
            onClick={handleExport}
            disabled={exporting}
            isLoading={exporting}
          >
            {exporting ? "Preparing your export..." : "Download my data"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Delete my account
          </CardTitle>
          <CardDescription>
            Permanently erase your account and personal data (right to
            erasure). This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Deleting your account removes your profile, reservations, reviews,
            loyalty points, preferences and usage logs, and signs you out. If
            you still manage restaurants or have a partner billing account, you
            will need to transfer or archive them first. For manual assistance,
            contact <span className="font-medium">privacy@reservatoo.com</span>.
          </p>

          {blockedMessage && (
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4" />
              <AlertTitle>Account deletion blocked</AlertTitle>
              <AlertDescription>{blockedMessage}</AlertDescription>
            </Alert>
          )}

          {!confirmingDelete ? (
            <Button
              variant="destructive"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete my account
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Type{" "}
                <span className="font-semibold text-foreground">DELETE</span>{" "}
                to confirm:
              </p>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={`Type ${CONFIRM_TEXT} to confirm`}
                className="max-w-xs"
                aria-label={`Type ${CONFIRM_TEXT} to confirm`}
                disabled={deleting}
              />
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={!canConfirmDelete}
                  isLoading={deleting}
                >
                  Permanently delete my account
                </Button>
                <Button
                  variant="outline"
                  onClick={resetConfirmation}
                  disabled={deleting}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
