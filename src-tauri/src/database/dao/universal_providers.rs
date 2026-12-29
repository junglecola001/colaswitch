//! 统一供应商 (Universal Provider) DAO
//!
//! 提供统一供应商的 CRUD 操作。

use crate::database::{lock_conn, to_json_string, Database};
use crate::app_config::AppType;
use crate::error::AppError;
use crate::provider::{Provider, UniversalProvider};
use rusqlite::{Connection, OptionalExtension};
use std::collections::HashMap;

/// 统一供应商的 Settings Key
const UNIVERSAL_PROVIDERS_KEY: &str = "universal_providers";

impl Database {
    /// 获取所有统一供应商
    pub fn get_all_universal_providers(
        &self,
    ) -> Result<HashMap<String, UniversalProvider>, AppError> {
        let conn = lock_conn!(self.conn);
        Self::read_universal_providers(&conn)
    }

    fn read_universal_providers(
        conn: &Connection,
    ) -> Result<HashMap<String, UniversalProvider>, AppError> {
        let result: Option<String> = conn
            .query_row(
                "SELECT value FROM settings WHERE key = ?",
                [UNIVERSAL_PROVIDERS_KEY],
                |row| row.get(0),
            )
            .optional()?;

        match result {
            Some(json) => serde_json::from_str(&json)
                .map_err(|e| AppError::Database(format!("解析统一供应商数据失败: {e}"))),
            None => Ok(HashMap::new()),
        }
    }

    /// 获取单个统一供应商
    pub fn get_universal_provider(&self, id: &str) -> Result<Option<UniversalProvider>, AppError> {
        let providers = self.get_all_universal_providers()?;
        Ok(providers.get(id).cloned())
    }

    /// 保存统一供应商（添加或更新）
    pub fn save_universal_provider(&self, provider: &UniversalProvider) -> Result<(), AppError> {
        let mut conn = lock_conn!(self.conn);
        let tx = conn.transaction()?;
        let mut providers = Self::read_universal_providers(&tx)?;
        providers.insert(provider.id.clone(), provider.clone());
        Self::save_all_universal_providers(&tx, &providers)?;
        tx.commit()?;
        Ok(())
    }

    pub(crate) fn save_universal_assignment(
        &self,
        provider: &UniversalProvider,
        app_type: &AppType,
        child: &Provider,
    ) -> Result<(), AppError> {
        let mut conn = lock_conn!(self.conn);
        let tx = conn.transaction()?;
        let mut providers = Self::read_universal_providers(&tx)?;
        providers.insert(provider.id.clone(), provider.clone());
        Self::save_provider_in(&tx, app_type, child)?;
        Self::save_all_universal_providers(&tx, &providers)?;
        tx.commit()?;
        Ok(())
    }

    /// 删除统一供应商
    pub fn delete_universal_provider(&self, id: &str) -> Result<bool, AppError> {
        let mut conn = lock_conn!(self.conn);
        let tx = conn.transaction()?;
        let mut providers = Self::read_universal_providers(&tx)?;
        let existed = providers.remove(id).is_some();
        if existed {
            Self::save_all_universal_providers(&tx, &providers)?;
        }
        tx.commit()?;
        Ok(existed)
    }

    /// 保存所有统一供应商（内部方法）
    fn save_all_universal_providers(
        conn: &Connection,
        providers: &HashMap<String, UniversalProvider>,
    ) -> Result<(), AppError> {
        let json = to_json_string(providers)?;

        conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
            [UNIVERSAL_PROVIDERS_KEY, &json],
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

        Ok(())
    }
}
