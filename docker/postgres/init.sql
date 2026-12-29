\getenv app_password POSTGRES_APP_PASSWORD
CREATE ROLE make_program LOGIN PASSWORD :'app_password';
ALTER DATABASE make_program OWNER TO make_program;
