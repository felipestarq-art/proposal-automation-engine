#!/usr/bin/env node

/**
 * Proposal Automation Engine - Node.js Client Example
 *
 * This example demonstrates how to integrate with the Proposal Automation Engine
 * from a Node.js application.
 *
 * Installation:
 * npm install axios dotenv
 *
 * Usage:
 * node examples/client-example.js
 */

const axios = require('axios');
require('dotenv').config();

// ==========================================
// Configuration
// ==========================================

const API_BASE_URL = process.env.API_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'your-api-key-here';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${API_KEY}`,
  },
  timeout: 10000,
});

// ==========================================
// Client Functions
// ==========================================

/**
 * Check API health
 */
async function checkHealth() {
  try {
    console.log('\n📋 Checking API Health...');
    const response = await client.get('/health');
    console.log('✅ API is healthy', response.data);
    return true;
  } catch (error) {
    console.error('❌ API health check failed', error.message);
    return false;
  }
}

/**
 * Get all discount rules
 */
async function getRules() {
  try {
    console.log('\n📋 Fetching Discount Rules...');
    const response = await client.get('/api/rules');
    console.log(`✅ Found ${response.data.total} rules:`);
    response.data.rules.forEach((rule) => {
      console.log(`  - ${rule.name} (${rule.id}): ${rule.discountPercent}%`);
    });
    return response.data.rules;
  } catch (error) {
    console.error('❌ Failed to fetch rules', error.message);
    throw error;
  }
}

/**
 * Get configuration
 */
async function getConfig() {
  try {
    console.log('\n⚙️ Fetching Configuration...');
    const response = await client.get('/api/config');
    console.log('✅ Configuration:');
    console.log(
      `  Default Margin: ${response.data.discountPolicy.defaultMargin}%`
    );
    console.log(
      `  Max Discount: ${response.data.discountPolicy.maxDiscount}%`
    );
    console.log(
      `  Approval Threshold: ${response.data.discountPolicy.adminApprovalThreshold}%`
    );
    return response.data;
  } catch (error) {
    console.error('❌ Failed to fetch config', error.message);
    throw error;
  }
}

/**
 * Create a proposal and evaluate discount
 */
async function createProposal(proposalData) {
  try {
    console.log('\n📝 Creating Proposal...');
    console.log(`  CRM ID: ${proposalData.crmId}`);
    console.log(`  Customer: ${proposalData.customer.name}`);
    console.log(`  Total Items: ${proposalData.items.length}`);

    const response = await client.post('/api/proposals/create', proposalData);

    console.log('\n✅ Proposal Created Successfully!');
    console.log(
      `  Proposal ID: ${response.data.proposalId}`
    );
    console.log(`  Status: ${response.data.status}`);
    console.log(
      `  Total Value: $${response.data.totalValue.toFixed(2)}`
    );
    console.log(
      `  Discount Applied: ${response.data.discountApplied.toFixed(2)}%`
    );
    console.log(
      `  Discount Amount: $${response.data.discountAmount.toFixed(2)}`
    );
    console.log(
      `  Final Value: $${response.data.finalValue.toFixed(2)}`
    );
    console.log(`  Margin Impact: ${response.data.marginImpact}`);
    console.log(
      `  Approval Required: ${response.data.approvalRequired ? 'YES' : 'NO'}`
    );

    if (response.data.auditTrail.rulesApplied.length > 0) {
      console.log('\n  Rules Applied:');
      response.data.auditTrail.rulesApplied.forEach((rule) => {
        console.log(
          `    - ${rule.ruleName}: +${rule.discountPercent}%`
        );
      });
    }

    return response.data;
  } catch (error) {
    if (error.response?.status === 400) {
      console.error('❌ Invalid Request:');
      error.response.data.details?.forEach((detail) => {
        console.error(`  ${detail.field}: ${detail.message}`);
      });
    } else {
      console.error('❌ Failed to create proposal', error.message);
    }
    throw error;
  }
}

// ==========================================
// Example Usage Scenarios
// ==========================================

/**
 * Scenario 1: Simple consultation service
 */
function getSimpleProposal() {
  return {
    crmId: 'demo_deal_001',
    customer: {
      id: 'demo_cust_001',
      name: 'Acme Corp',
      segment: 'medium',
      region: 'northeast',
    },
    items: [
      {
        productId: 'svc_001',
        description: 'Business Consulting - 40 hours',
        quantity: 40,
        unitPrice: 150.0,
        category: 'services',
      },
    ],
    requestedDiscountPercent: 0,
    metadata: {
      salesmanId: 'demo_user_001',
    },
  };
}

/**
 * Scenario 2: Large enterprise deal with multiple services
 */
function getEnterpriseProposal() {
  return {
    crmId: 'demo_deal_002',
    customer: {
      id: 'demo_cust_002',
      name: 'Global Industries Inc',
      segment: 'enterprise',
      region: 'center',
    },
    items: [
      {
        productId: 'svc_002',
        description: 'Strategic Planning',
        quantity: 1,
        unitPrice: 50000.0,
        category: 'consulting',
      },
      {
        productId: 'svc_003',
        description: 'Implementation Services',
        quantity: 20,
        unitPrice: 200.0,
        category: 'services',
      },
      {
        productId: 'prod_001',
        description: 'Software Licenses',
        quantity: 100,
        unitPrice: 100.0,
        category: 'products',
      },
    ],
    requestedDiscountPercent: 5.0,
    metadata: {
      salesmanId: 'demo_user_002',
      partnerTier: 'platinum',
    },
  };
}

/**
 * Scenario 3: Bulk order with volume discount opportunity
 */
function getVolumeDealProposal() {
  return {
    crmId: 'demo_deal_003',
    customer: {
      id: 'demo_cust_003',
      name: 'Retail Distribution Network',
      segment: 'large',
      region: 'south',
    },
    items: [
      {
        productId: 'prod_002',
        description: 'Product License Pack',
        quantity: 500,
        unitPrice: 50.0,
        category: 'products',
      },
    ],
    requestedDiscountPercent: 0,
    metadata: {
      salesmanId: 'demo_user_003',
      orderType: 'bulk_purchase',
    },
  };
}

// ==========================================
// Main Execution
// ==========================================

async function main() {
  console.log('🚀 Proposal Automation Engine - Node.js Client Example');
  console.log('═════════════════════════════════════════════════════════');
  console.log(`API Base URL: ${API_BASE_URL}`);

  try {
    // 1. Check API health
    const isHealthy = await checkHealth();
    if (!isHealthy) {
      console.error('\n❌ Cannot proceed without healthy API');
      process.exit(1);
    }

    // 2. Get configuration
    await getConfig();

    // 3. Get discount rules
    await getRules();

    // 4. Create proposals with different scenarios
    console.log('\n\n📋 Processing Example Proposals...');
    console.log('═════════════════════════════════════════════════════════');

    // Scenario 1: Simple proposal
    console.log('\n🎯 SCENARIO 1: Simple Consultation Service');
    await createProposal(getSimpleProposal());

    // Scenario 2: Enterprise deal
    console.log('\n🎯 SCENARIO 2: Large Enterprise Deal');
    await createProposal(getEnterpriseProposal());

    // Scenario 3: Volume deal
    console.log('\n🎯 SCENARIO 3: Bulk Order (Volume Discount)');
    await createProposal(getVolumeDealProposal());

    console.log('\n\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('\n❌ Error during execution:', error.message);
    process.exit(1);
  }
}

// ==========================================
// Helper Functions for Batch Processing
// ==========================================

/**
 * Create multiple proposals from an array
 */
async function createProposalBatch(proposals) {
  const results = [];
  const errors = [];

  console.log(`\n📦 Processing ${proposals.length} proposals...`);

  for (const proposal of proposals) {
    try {
      const result = await createProposal(proposal);
      results.push(result);
    } catch (error) {
      errors.push({
        crmId: proposal.crmId,
        error: error.message,
      });
    }
  }

  console.log(`\n📊 Batch Results:`);
  console.log(`  ✅ Successful: ${results.length}`);
  console.log(`  ❌ Failed: ${errors.length}`);

  if (errors.length > 0) {
    console.log('\nErrors:');
    errors.forEach((err) => {
      console.log(`  - ${err.crmId}: ${err.error}`);
    });
  }

  return { results, errors };
}

/**
 * Export results to JSON
 */
function exportResults(data, filename) {
  const fs = require('fs');
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(`\n✅ Results exported to: ${filename}`);
}

// ==========================================
// CLI Interface (if running directly)
// ==========================================

if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  createProposal,
  getRules,
  getConfig,
  checkHealth,
  createProposalBatch,
  exportResults,
  getSimpleProposal,
  getEnterpriseProposal,
  getVolumeDealProposal,
};
