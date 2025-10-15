import { testDynamicSupabaseConnection, getDashboardDataFromSupabase, getDynamicSupabaseClient } from './server/lib/dynamicSupabase';

async function testConnection() {
  try {
    const clientId = '1'; // Default admin client
    const tenantId = 'tenant_a'; // Matching the tenant mapping
    
    console.log('🔍 Testing Supabase connection for client:', clientId);
    console.log('');
    
    // Test connection
    const isConnected = await testDynamicSupabaseConnection(clientId);
    
    if (!isConnected) {
      console.log('❌ Connection test failed');
      process.exit(1);
    }
    
    console.log('✅ Connection test successful!');
    console.log('');
    
    // Try to get dashboard data
    console.log('📊 Fetching dashboard data from dashboard_completo_v5_base table...');
    const data = await getDashboardDataFromSupabase(clientId, tenantId);
    
    if (data === null) {
      console.log('❌ Failed to fetch dashboard data');
      process.exit(1);
    }
    
    console.log('✅ Successfully retrieved data!');
    console.log('📈 Number of records:', data.length);
    console.log('');
    
    if (data.length > 0) {
      console.log('📄 Sample record (first one):');
      console.log(JSON.stringify(data[0], null, 2));
    }
    
    // Try direct query to see all data
    console.log('');
    console.log('🔍 Fetching ALL data from dashboard_completo_v5_base (no filters)...');
    const client = getDynamicSupabaseClient(clientId);
    if (client) {
      const { data: allData, error } = await client
        .from('dashboard_completo_v5_base')
        .select('*')
        .order('ultimo_contato', { ascending: false });
        
      if (error) {
        console.log('❌ Error fetching all data:', error.message);
      } else {
        console.log('✅ Total records in table:', allData?.length || 0);
        if (allData && allData.length > 0) {
          console.log('');
          console.log('📋 All records:');
          allData.forEach((record, index) => {
            console.log(`\n${index + 1}. ${record.nome_completo || 'No name'} (${record.telefone})`);
            console.log(`   Email: ${record.email_principal || 'N/A'}`);
            console.log(`   Status: ${record.status_atendimento || 'N/A'}`);
            console.log(`   Last contact: ${record.ultimo_contato || 'N/A'}`);
          });
        }
      }
    }
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
  process.exit(0);
}

testConnection();
