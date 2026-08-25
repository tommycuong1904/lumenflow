#![no_std]

#[cfg(test)]
extern crate std;

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token, Address, Env, String, Symbol, Vec,
};

const EVENT_ESCROW_CREATED: Symbol = symbol_short!("created");
const EVENT_ESCROW_RELEASED: Symbol = symbol_short!("released");
const EVENT_ESCROW_REFUNDED: Symbol = symbol_short!("refunded");
const EVENT_INVOICE_CREATED: Symbol = symbol_short!("invcreate");
const EVENT_INVOICE_FUNDED: Symbol = symbol_short!("invfund");
const EVENT_INVOICE_RELEASED: Symbol = symbol_short!("invrel");

const ESCROW_COUNTER: Symbol = symbol_short!("ESCROW");
const INVOICE_COUNTER: Symbol = symbol_short!("INVOICE");
const BASIS_POINTS_TOTAL: u32 = 10_000;
const MAX_INVOICE_RECIPIENTS: u32 = 3;

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Escrow(u64),
    Invoice(u64),
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum InvoiceStatus {
    Created,
    Funded,
    Released,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct RecipientShare {
    pub address: Address,
    pub basis_points: u32,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct InvoiceRecord {
    pub id: u64,
    pub creator: Address,
    pub payer: Address,
    pub token: Address,
    pub total_amount: i128,
    pub recipients: Vec<RecipientShare>,
    pub memo: String,
    pub status: InvoiceStatus,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum EscrowStatus {
    Created,
    Released,
    Refunded,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct EscrowRecord {
    pub id: u64,
    pub payer: Address,
    pub payee: Address,
    pub amount: i128,
    pub memo: String,
    pub status: EscrowStatus,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct EscrowReadModel {
    pub id: u64,
    pub payer: Address,
    pub payee: Address,
    pub amount: i128,
    pub memo: String,
    pub status: EscrowStatus,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct EscrowEvent {
    pub escrow_id: u64,
    pub payer: Address,
    pub payee: Address,
    pub amount: i128,
    pub memo: String,
    pub status: EscrowStatus,
    pub timestamp: u64,
}

#[contract]
pub struct EscrowVaultContract;

#[contractimpl]
impl EscrowVaultContract {
    pub fn create_invoice(
        env: Env,
        creator: Address,
        payer: Address,
        token_address: Address,
        total_amount: i128,
        recipients: Vec<RecipientShare>,
        memo: String,
    ) -> u64 {
        creator.require_auth();

        if total_amount <= 0 {
            panic!("invoice amount must be positive");
        }
        if recipients.len() == 0 || recipients.len() > MAX_INVOICE_RECIPIENTS {
            panic!("invoice must have one to three recipients");
        }

        let mut total_basis_points = 0_u32;
        for recipient in recipients.iter() {
            if recipient.basis_points == 0 {
                panic!("recipient share must be positive");
            }
            total_basis_points = total_basis_points
                .checked_add(recipient.basis_points)
                .unwrap_or_else(|| panic!("recipient shares overflow"));
        }
        if total_basis_points != BASIS_POINTS_TOTAL {
            panic!("recipient shares must total 10000 basis points");
        }

        let next_id = env
            .storage()
            .persistent()
            .get::<_, u64>(&INVOICE_COUNTER)
            .unwrap_or(0)
            + 1;
        let now = env.ledger().timestamp();
        let invoice = InvoiceRecord {
            id: next_id,
            creator: creator.clone(),
            payer: payer.clone(),
            token: token_address.clone(),
            total_amount,
            recipients: recipients.clone(),
            memo: memo.clone(),
            status: InvoiceStatus::Created,
            created_at: now,
            updated_at: now,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Invoice(next_id), &invoice);
        env.storage().persistent().set(&INVOICE_COUNTER, &next_id);
        env.events().publish(
            (EVENT_INVOICE_CREATED, next_id),
            (creator, payer, token_address, total_amount, recipients, memo),
        );

        next_id
    }

    pub fn fund_invoice(env: Env, id: u64, payer: Address, amount: i128) {
        payer.require_auth();

        let mut invoice = Self::get_invoice(env.clone(), id);
        if invoice.payer != payer {
            panic!("payer mismatch");
        }
        if invoice.status != InvoiceStatus::Created {
            panic!("invoice not fundable");
        }
        if amount != invoice.total_amount {
            panic!("funding amount mismatch");
        }

        let client = token::Client::new(&env, &invoice.token);
        client.transfer(&payer, &env.current_contract_address(), &amount);

        let now = env.ledger().timestamp();
        invoice.status = InvoiceStatus::Funded;
        invoice.updated_at = now;
        env.storage()
            .persistent()
            .set(&DataKey::Invoice(id), &invoice);
        env.events().publish(
            (EVENT_INVOICE_FUNDED, id),
            (invoice.payer, invoice.token, amount, now),
        );
    }

    pub fn confirm_and_release(env: Env, id: u64, payer: Address) {
        payer.require_auth();

        let mut invoice = Self::get_invoice(env.clone(), id);
        if invoice.payer != payer {
            panic!("payer mismatch");
        }
        if invoice.status != InvoiceStatus::Funded {
            panic!("invoice not releasable");
        }

        let client = token::Client::new(&env, &invoice.token);
        let mut distributed = 0_i128;
        for (index, recipient) in invoice.recipients.iter().enumerate() {
            let amount = if (index as u32) == invoice.recipients.len() - 1 {
                invoice.total_amount - distributed
            } else {
                invoice.total_amount * i128::from(recipient.basis_points)
                    / i128::from(BASIS_POINTS_TOTAL)
            };
            if amount <= 0 {
                panic!("recipient amount must be positive");
            }
            client.transfer(&env.current_contract_address(), &recipient.address, &amount);
            distributed += amount;
        }

        let now = env.ledger().timestamp();
        invoice.status = InvoiceStatus::Released;
        invoice.updated_at = now;
        env.storage()
            .persistent()
            .set(&DataKey::Invoice(id), &invoice);
        env.events().publish(
            (EVENT_INVOICE_RELEASED, id),
            (invoice.payer, invoice.total_amount, now),
        );
    }

    pub fn get_invoice(env: Env, id: u64) -> InvoiceRecord {
        env.storage()
            .persistent()
            .get(&DataKey::Invoice(id))
            .unwrap_or_else(|| panic!("invoice not found"))
    }

    pub fn get_invoice_count(env: Env) -> u64 {
        env.storage()
            .persistent()
            .get::<_, u64>(&INVOICE_COUNTER)
            .unwrap_or(0)
    }

    pub fn create_escrow(
        env: Env,
        payer: Address,
        payee: Address,
        amount: i128,
        memo: String,
    ) -> u64 {
        payer.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let next_id = env
            .storage()
            .persistent()
            .get::<_, u64>(&ESCROW_COUNTER)
            .unwrap_or(0)
            + 1;

        let now = env.ledger().timestamp();
        let escrow = EscrowRecord {
            id: next_id,
            payer: payer.clone(),
            payee: payee.clone(),
            amount,
            memo: memo.clone(),
            status: EscrowStatus::Created,
            created_at: now,
            updated_at: now,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Escrow(next_id), &escrow);
        env.storage().persistent().set(&ESCROW_COUNTER, &next_id);
        env.events().publish(
            (EVENT_ESCROW_CREATED, next_id),
            EscrowEvent {
                escrow_id: next_id,
                payer,
                payee,
                amount,
                memo,
                status: EscrowStatus::Created,
                timestamp: now,
            },
        );

        next_id
    }

    pub fn release_escrow(env: Env, id: u64, payer: Address) {
        payer.require_auth();

        let mut escrow = Self::get_escrow(env.clone(), id);
        if escrow.payer != payer {
            panic!("payer mismatch");
        }
        if escrow.status != EscrowStatus::Created {
            panic!("escrow not releasable");
        }

        let now = env.ledger().timestamp();
        escrow.status = EscrowStatus::Released;
        escrow.updated_at = now;
        env.storage()
            .persistent()
            .set(&DataKey::Escrow(id), &escrow);
        env.events().publish(
            (EVENT_ESCROW_RELEASED, id),
            EscrowEvent {
                escrow_id: id,
                payer: escrow.payer,
                payee: escrow.payee,
                amount: escrow.amount,
                memo: escrow.memo.clone(),
                status: EscrowStatus::Released,
                timestamp: now,
            },
        );
    }

    pub fn refund_escrow(env: Env, id: u64, payer: Address) {
        payer.require_auth();

        let mut escrow = Self::get_escrow(env.clone(), id);
        if escrow.payer != payer {
            panic!("payer mismatch");
        }
        if escrow.status != EscrowStatus::Created {
            panic!("escrow not refundable");
        }

        let now = env.ledger().timestamp();
        escrow.status = EscrowStatus::Refunded;
        escrow.updated_at = now;
        env.storage()
            .persistent()
            .set(&DataKey::Escrow(id), &escrow);
        env.events().publish(
            (EVENT_ESCROW_REFUNDED, id),
            EscrowEvent {
                escrow_id: id,
                payer: escrow.payer,
                payee: escrow.payee,
                amount: escrow.amount,
                memo: escrow.memo.clone(),
                status: EscrowStatus::Refunded,
                timestamp: now,
            },
        );
    }

    pub fn get_escrow(env: Env, id: u64) -> EscrowRecord {
        env.storage()
            .persistent()
            .get(&DataKey::Escrow(id))
            .unwrap_or_else(|| panic!("escrow not found"))
    }

    pub fn get_escrow_read_model(env: Env, id: u64) -> EscrowReadModel {
        let escrow = Self::get_escrow(env, id);
        EscrowReadModel {
            id: escrow.id,
            payer: escrow.payer,
            payee: escrow.payee,
            amount: escrow.amount,
            memo: escrow.memo,
            status: escrow.status,
            created_at: escrow.created_at,
            updated_at: escrow.updated_at,
        }
    }

    pub fn get_escrow_count(env: Env) -> u64 {
        env.storage()
            .persistent()
            .get::<_, u64>(&ESCROW_COUNTER)
            .unwrap_or(0)
    }
}

#[cfg(test)]
mod tests {
    extern crate std;

    use super::{
        EscrowStatus, EscrowVaultContract, EscrowVaultContractClient, InvoiceStatus, RecipientShare,
    };
    use soroban_sdk::{
        testutils::{Address as _, Ledger},
        token, Address, Env, String, Vec,
    };

    #[test]
    fn create_escrow_persists_created_state() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(1_700_000_000);

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let memo = String::from_str(&env, "Milestone 1");

        let escrow_id = client.create_escrow(&payer, &payee, &250_i128, &memo);
        let escrow = client.get_escrow(&escrow_id);
        let read_model = client.get_escrow_read_model(&escrow_id);

        assert_eq!(escrow.id, 1);
        assert_eq!(read_model.id, 1);
        assert_eq!(escrow.payer, payer.clone());
        assert_eq!(escrow.payee, payee.clone());
        assert_eq!(escrow.amount, 250);
        assert_eq!(escrow.memo, String::from_str(&env, "Milestone 1"));
        assert_eq!(escrow.status, EscrowStatus::Created);
        assert_eq!(escrow.created_at, 1_700_000_000);
        assert_eq!(escrow.updated_at, 1_700_000_000);
        assert_eq!(client.get_escrow_count(), 1);
    }

    #[test]
    fn release_escrow_updates_status() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(1_700_000_000);

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let memo = String::from_str(&env, "Milestone 1");

        let escrow_id = client.create_escrow(&payer, &payee, &250_i128, &memo);
        env.ledger().set_timestamp(1_700_000_123);
        client.release_escrow(&escrow_id, &payer);

        let escrow = client.get_escrow(&escrow_id);
        assert_eq!(escrow.status, EscrowStatus::Released);
        assert_eq!(escrow.created_at, 1_700_000_000);
        assert_eq!(escrow.updated_at, 1_700_000_123);
    }

    #[test]
    fn refund_escrow_updates_status() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(1_700_000_000);

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let memo = String::from_str(&env, "Milestone 1");

        let escrow_id = client.create_escrow(&payer, &payee, &250_i128, &memo);
        env.ledger().set_timestamp(1_700_000_456);
        client.refund_escrow(&escrow_id, &payer);

        let escrow = client.get_escrow(&escrow_id);
        assert_eq!(escrow.status, EscrowStatus::Refunded);
        assert_eq!(escrow.created_at, 1_700_000_000);
        assert_eq!(escrow.updated_at, 1_700_000_456);
    }

    #[test]
    #[should_panic(expected = "amount must be positive")]
    fn create_escrow_rejects_non_positive_amount() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let memo = String::from_str(&env, "Invalid amount");

        let _ = client.create_escrow(&payer, &payee, &0_i128, &memo);
    }

    #[test]
    #[should_panic(expected = "escrow not releasable")]
    fn released_escrow_cannot_be_released_twice() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let memo = String::from_str(&env, "Milestone 1");

        let escrow_id = client.create_escrow(&payer, &payee, &250_i128, &memo);
        client.release_escrow(&escrow_id, &payer);
        client.release_escrow(&escrow_id, &payer);
    }

    #[test]
    #[should_panic(expected = "payer mismatch")]
    fn refund_escrow_rejects_non_owner() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let stranger = Address::generate(&env);
        let memo = String::from_str(&env, "Refund guard");

        let escrow_id = client.create_escrow(&payer, &payee, &250_i128, &memo);
        client.refund_escrow(&escrow_id, &stranger);
    }

    fn invoice_recipients(env: &Env, first: &Address, second: &Address) -> Vec<RecipientShare> {
        let mut recipients = Vec::new(env);
        recipients.push_back(RecipientShare {
            address: first.clone(),
            basis_points: 8_000,
        });
        recipients.push_back(RecipientShare {
            address: second.clone(),
            basis_points: 2_000,
        });
        recipients
    }

    #[test]
    fn create_invoice_persists_split_configuration() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(1_700_000_000);

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let creator = Address::generate(&env);
        let payer = Address::generate(&env);
        let first = Address::generate(&env);
        let second = Address::generate(&env);
        let token_address = Address::generate(&env);
        let recipients = invoice_recipients(&env, &first, &second);

        let invoice_id = client.create_invoice(
            &creator,
            &payer,
            &token_address,
            &1_000_i128,
            &recipients,
            &String::from_str(&env, "Website milestone"),
        );
        let invoice = client.get_invoice(&invoice_id);

        assert_eq!(invoice.id, 1);
        assert_eq!(invoice.creator, creator);
        assert_eq!(invoice.payer, payer);
        assert_eq!(invoice.total_amount, 1_000);
        assert_eq!(invoice.recipients.len(), 2);
        assert_eq!(invoice.status, InvoiceStatus::Created);
        assert_eq!(client.get_invoice_count(), 1);
    }

    #[test]
    fn fund_and_release_invoice_splits_token_balances() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(1_700_000_000);

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let admin = Address::generate(&env);
        let payer = Address::generate(&env);
        let first = Address::generate(&env);
        let second = Address::generate(&env);
        let token_address = env.register_stellar_asset_contract(admin.clone());
        let asset = token::StellarAssetClient::new(&env, &token_address);
        let token_client = token::Client::new(&env, &token_address);
        asset.mint(&payer, &1_000);
        let recipients = invoice_recipients(&env, &first, &second);

        let invoice_id = client.create_invoice(
            &admin,
            &payer,
            &token_address,
            &1_000_i128,
            &recipients,
            &String::from_str(&env, "Split payment"),
        );
        client.fund_invoice(&invoice_id, &payer, &1_000);
        assert_eq!(token_client.balance(&contract_id), 1_000);
        assert_eq!(client.get_invoice(&invoice_id).status, InvoiceStatus::Funded);

        client.confirm_and_release(&invoice_id, &payer);

        assert_eq!(token_client.balance(&contract_id), 0);
        assert_eq!(token_client.balance(&first), 800);
        assert_eq!(token_client.balance(&second), 200);
        assert_eq!(client.get_invoice(&invoice_id).status, InvoiceStatus::Released);
    }

    #[test]
    #[should_panic(expected = "funding amount mismatch")]
    fn fund_invoice_rejects_wrong_amount() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let creator = Address::generate(&env);
        let payer = Address::generate(&env);
        let first = Address::generate(&env);
        let second = Address::generate(&env);
        let token_address = Address::generate(&env);
        let recipients = invoice_recipients(&env, &first, &second);
        let invoice_id = client.create_invoice(
            &creator,
            &payer,
            &token_address,
            &1_000_i128,
            &recipients,
            &String::from_str(&env, "Wrong amount"),
        );

        client.fund_invoice(&invoice_id, &payer, &999);
    }

    #[test]
    #[should_panic(expected = "recipient shares must total 10000 basis points")]
    fn create_invoice_rejects_invalid_shares() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let creator = Address::generate(&env);
        let payer = Address::generate(&env);
        let first = Address::generate(&env);
        let second = Address::generate(&env);
        let token_address = Address::generate(&env);
        let mut recipients = Vec::new(&env);
        recipients.push_back(RecipientShare {
            address: first,
            basis_points: 7_000,
        });
        recipients.push_back(RecipientShare {
            address: second,
            basis_points: 2_000,
        });

        client.create_invoice(
            &creator,
            &payer,
            &token_address,
            &1_000_i128,
            &recipients,
            &String::from_str(&env, "Invalid shares"),
        );
    }

    #[test]
    #[should_panic(expected = "invoice not releasable")]
    fn invoice_cannot_be_released_twice() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(EscrowVaultContract, ());
        let client = EscrowVaultContractClient::new(&env, &contract_id);
        let admin = Address::generate(&env);
        let payer = Address::generate(&env);
        let first = Address::generate(&env);
        let second = Address::generate(&env);
        let token_address = env.register_stellar_asset_contract(admin.clone());
        let asset = token::StellarAssetClient::new(&env, &token_address);
        asset.mint(&payer, &1_000);
        let recipients = invoice_recipients(&env, &first, &second);
        let invoice_id = client.create_invoice(
            &admin,
            &payer,
            &token_address,
            &1_000_i128,
            &recipients,
            &String::from_str(&env, "Double release"),
        );

        client.fund_invoice(&invoice_id, &payer, &1_000);
        client.confirm_and_release(&invoice_id, &payer);
        client.confirm_and_release(&invoice_id, &payer);
    }
}
