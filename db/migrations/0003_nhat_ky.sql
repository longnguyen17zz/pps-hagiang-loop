-- 0001 đã chặn sửa, xóa từng dòng ở năm bảng chỉ được thêm, nhưng TRUNCATE không đi qua trigger theo dòng nên vẫn xóa sạch được.
-- Trigger này cũng chạy khi bảng bị kéo theo bởi TRUNCATE ... CASCADE ở bảng khác.
CREATE TRIGGER keep_all_access_log BEFORE TRUNCATE ON access_log FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER keep_all_audit_log BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER keep_all_status_history BEFORE TRUNCATE ON status_history FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER keep_all_price_include BEFORE TRUNCATE ON price_include FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER keep_all_incident_step BEFORE TRUNCATE ON incident_step FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
