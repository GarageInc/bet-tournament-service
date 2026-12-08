-- Unused by current queries; every rollback paid non-HOT update cost for status.
DROP INDEX IF EXISTS "bet_ledger_player_id_idx";
DROP INDEX IF EXISTS "bet_ledger_status_idx";
