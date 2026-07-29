-- Proposal Automation Engine Database Initialization
-- Run this script to set up the database schema

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "json";

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crm_id VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  segment VARCHAR(50) NOT NULL CHECK (segment IN ('small', 'medium', 'large', 'enterprise')),
  region VARCHAR(100) NOT NULL,
  risk_rating VARCHAR(20) CHECK (risk_rating IN ('low', 'medium', 'high')),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Proposals table
CREATE TABLE IF NOT EXISTS proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crm_id VARCHAR(255) NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES customers(id),
  total_value DECIMAL(19, 2) NOT NULL,
  discount_applied DECIMAL(5, 2) NOT NULL,
  discount_amount DECIMAL(19, 2) NOT NULL,
  final_value DECIMAL(19, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected', 'expired')),
  margin_impact VARCHAR(20) NOT NULL CHECK (margin_impact IN ('safe', 'warning', 'critical')),
  approval_required BOOLEAN NOT NULL DEFAULT FALSE,
  document_url VARCHAR(500),
  pdf_url VARCHAR(500),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Proposal line items table
CREATE TABLE IF NOT EXISTS proposal_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  product_id VARCHAR(255) NOT NULL,
  description VARCHAR(500) NOT NULL,
  quantity DECIMAL(19, 4) NOT NULL,
  unit_price DECIMAL(19, 2) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('services', 'products', 'consulting')),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Discount rules table
CREATE TABLE IF NOT EXISTS discount_rules (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  priority INTEGER NOT NULL DEFAULT 0,
  discount_percent DECIMAL(5, 2) NOT NULL,
  max_applicable_discount DECIMAL(5, 2),
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  conditions JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Discount approvals table
CREATE TABLE IF NOT EXISTS discount_approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID NOT NULL REFERENCES proposals(id),
  approver_id VARCHAR(255) NOT NULL,
  approver_name VARCHAR(255) NOT NULL,
  original_discount DECIMAL(5, 2) NOT NULL,
  approved_discount DECIMAL(5, 2) NOT NULL,
  comments TEXT,
  approved_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID REFERENCES proposals(id),
  action VARCHAR(100) NOT NULL,
  actor_id VARCHAR(255),
  actor_name VARCHAR(255),
  changes JSONB,
  ip_address INET,
  user_agent VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_proposals_customer_id ON proposals(customer_id);
CREATE INDEX idx_proposals_status ON proposals(status);
CREATE INDEX idx_proposals_created_at ON proposals(created_at DESC);
CREATE INDEX idx_proposals_expires_at ON proposals(expires_at);
CREATE INDEX idx_proposal_items_proposal_id ON proposal_items(proposal_id);
CREATE INDEX idx_discount_rules_enabled ON discount_rules(enabled);
CREATE INDEX idx_discount_approvals_proposal_id ON discount_approvals(proposal_id);
CREATE INDEX idx_discount_approvals_approver_id ON discount_approvals(approver_id);
CREATE INDEX idx_audit_logs_proposal_id ON audit_logs(proposal_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_customers_segment ON customers(segment);
CREATE INDEX idx_customers_region ON customers(region);

-- Insert default discount rules
INSERT INTO discount_rules (id, name, description, enabled, priority, discount_percent, requires_approval, conditions)
VALUES
  (
    'rule_volume_discount',
    'Volume Discount',
    'Apply discount based on order volume',
    TRUE,
    1,
    2.50,
    FALSE,
    '{"type":"volume","operator":"custom","value":"evaluated_by_tiers"}'::JSONB
  ),
  (
    'rule_customer_segment',
    'Customer Segment Discount',
    'Apply discount based on customer segment',
    TRUE,
    2,
    3.00,
    FALSE,
    '{"type":"customer_segment","operator":"in_list","value":["large","enterprise"]}'::JSONB
  ),
  (
    'rule_category_discount',
    'Category Discount',
    'Apply discount based on product category',
    TRUE,
    3,
    2.00,
    FALSE,
    '{"type":"product_category","operator":"in_list","value":["services","consulting"]}'::JSONB
  )
ON CONFLICT (id) DO NOTHING;

-- Grant permissions to application user (if using separate user)
-- GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO pae_user;
-- GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO pae_user;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_proposals_updated_at BEFORE UPDATE ON proposals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_discount_rules_updated_at BEFORE UPDATE ON discount_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed test customer (optional)
-- INSERT INTO customers (crm_id, name, segment, region, risk_rating)
-- VALUES ('test_customer_001', 'Test Company LLC', 'medium', 'northeast', 'low')
-- ON CONFLICT (crm_id) DO NOTHING;
