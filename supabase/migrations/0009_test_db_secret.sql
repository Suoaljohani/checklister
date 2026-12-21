-- Isolated ED Checklist test project only. The matching plaintext secret is stored in the preview host environment.
insert into private.app_config (key, value)
values ('secret_sha256', '3fb4ee4f1ba2c472743032ea7eb304fe186e90a4444282cce99b726ca5b6fbe5')
on conflict (key) do update set value = excluded.value;
