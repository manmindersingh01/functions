const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

const handler = async (request: Request): Promise<Response> => {
  // Add CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('Function invoked');

    const requestData = await request.json();
    console.log('Request data:', requestData);

    const { email, name, message, subject, html, from } = requestData;

    // Validate required fields
    if (!email) {
      throw new Error('Email is required');
    }

    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY environment variable is not set');
    }

    console.log('Sending email to:', email);

    // Build email payload
    const emailPayload: any = {
      from: from || 'onboarding@resend.dev', // TODO: Change to your verified domain
      to: email,
      subject: subject || 'Welcome!',
    };

    // Use custom HTML if provided, otherwise build from name and message
    if (html) {
      emailPayload.html = html;
      emailPayload.text = message || '';
    } else {
      if (!name || !message) {
        throw new Error('Either html or both name and message are required');
      }
      emailPayload.html = `<strong>Hello ${name}!</strong><p>${message}</p>`;
      emailPayload.text = message;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify(emailPayload),
    });

    const data = await res.json();
    console.log('Resend API response:', data);

    if (!res.ok) {
      console.error('Resend API error:', data);
      return new Response(JSON.stringify({ error: 'Failed to send email', details: data }), {
        status: res.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Function error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};

Deno.serve(handler);
